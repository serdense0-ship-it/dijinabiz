import { useCallback, useEffect, useRef, useState } from 'react';

interface BluetoothNavigator extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      filters: Array<{ services: string[] }>;
      optionalServices?: string[];
    }) => Promise<{
      name?: string;
      addEventListener: (type: string, listener: () => void) => void;
      gatt?: {
        connected: boolean;
        connect: () => Promise<{
          getPrimaryService: (service: string) => Promise<{
            getCharacteristic: (characteristic: string) => Promise<{
              startNotifications: () => Promise<void>;
              addEventListener: (type: string, listener: (e: Event) => void) => void;
            }>;
          }>;
        }>;
        disconnect: () => void;
      };
    }>;
  };
}

function parseHeartRate(value: DataView): { bpm: number; contactDetected: boolean | null; rrMs: number[] } {
  const flags = value.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;
  const contactSupported = (flags & 0x04) !== 0;
  const contactDetected = contactSupported ? (flags & 0x02) !== 0 : null;
  let offset = 1;
  let bpm = 0;
  if (is16Bit) {
    bpm = value.getUint16(offset, true);
    offset += 2;
  } else {
    bpm = value.getUint8(offset);
    offset += 1;
  }

  const energyPresent = (flags & 0x08) !== 0;
  if (energyPresent) offset += 2;

  const rrPresent = (flags & 0x10) !== 0;
  const rrMs: number[] = [];
  if (rrPresent) {
    while (offset + 1 < value.byteLength) {
      const rawRr = value.getUint16(offset, true);
      rrMs.push(Math.round((rawRr / 1024) * 1000));
      offset += 2;
    }
  }

  return { bpm, contactDetected, rrMs };
}

export function useSmartwatchBLE() {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'demo'>('disconnected');
  const [deviceName, setDeviceName] = useState<string>('');
  const [liveBpm, setLiveBpm] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [contactDetected, setContactDetected] = useState<boolean | null>(null);
  const [rrIntervalMs, setRrIntervalMs] = useState<number | null>(null);
  const [history, setHistory] = useState<Array<{ time: string; bpm: number }>>([]);
  const [error, setError] = useState<string | null>(null);

  const gattRef = useRef<{ disconnect: () => void } | null>(null);
  const demoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSupported(typeof navigator !== 'undefined' && Boolean((navigator as BluetoothNavigator).bluetooth));
    return () => {
      if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
      if (gattRef.current) {
        try {
          gattRef.current.disconnect();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const pushSample = useCallback((bpm: number) => {
    const nowLabel = new Date().toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLiveBpm(bpm);
    setLastUpdated(nowLabel);
    setHistory((prev) => [...prev.slice(-29), { time: nowLabel, bpm }]);
  }, []);

  const disconnect = useCallback(() => {
    if (demoTimerRef.current) {
      window.clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    if (gattRef.current) {
      try {
        gattRef.current.disconnect();
      } catch {
        // ignore
      }
      gattRef.current = null;
    }
    setStatus('disconnected');
    setDeviceName('');
    setLiveBpm(null);
    setContactDetected(null);
    setRrIntervalMs(null);
    setError(null);
  }, []);

  const connectBLE = useCallback(async () => {
    setError(null);
    const nav = navigator as BluetoothNavigator;
    if (!nav.bluetooth) {
      setError(
        'Bu tarayıcı Web Bluetooth desteklemiyor. Android/Redmi cihazlarda Chrome veya APK sürümünü kullanabilirsiniz. Test için Demo Akışı başlatabilirsiniz.'
      );
      return;
    }

    if (demoTimerRef.current) {
      window.clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }

    try {
      setStatus('connecting');
      const device = await nav.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }],
        optionalServices: ['battery_service'],
      });

      device.addEventListener('gattserverdisconnected', () => {
        setStatus('disconnected');
        setContactDetected(null);
      });

      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error('GATT sunucusuna bağlanılamadı.');
      }
      gattRef.current = device.gatt ?? null;

      const service = await server.getPrimaryService('heart_rate');
      const characteristic = await service.getCharacteristic('heart_rate_measurement');

      characteristic.addEventListener('characteristicvaluechanged', (event: Event) => {
        const target = event.target as unknown as { value?: DataView };
        if (!target.value) return;
        const parsed = parseHeartRate(target.value);
        if (parsed.bpm > 25 && parsed.bpm < 240) {
          pushSample(parsed.bpm);
        }
        setContactDetected(parsed.contactDetected);
        if (parsed.rrMs.length > 0) {
          setRrIntervalMs(parsed.rrMs[parsed.rrMs.length - 1]);
        }
      });

      await characteristic.startNotifications();
      setDeviceName(device.name || 'Bluetooth Nabız Bandı');
      setStatus('connected');
    } catch (err: unknown) {
      setStatus('disconnected');
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('cancel')) {
        setError('Cihaz seçimi iptal edildi.');
      } else {
        setError(
          'Akıllı saate bağlanılamadı. Saatinizin Bluetooth ayarlarında "Nabız Yayını (HR Broadcast)" özelliğinin açık olduğundan emin olun.'
        );
      }
    }
  }, [pushSample]);

  const startDemoStream = useCallback(() => {
    setError(null);
    if (gattRef.current) {
      try {
        gattRef.current.disconnect();
      } catch {
        // ignore
      }
      gattRef.current = null;
    }
    if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);

    let base = 74;
    setDeviceName('Örnek Saat Akışı (Demo)');
    setStatus('demo');
    setContactDetected(true);
    pushSample(base);

    demoTimerRef.current = window.setInterval(() => {
      const drift = Math.round((Math.random() - 0.48) * 3);
      base = Math.max(60, Math.min(108, base + drift));
      setRrIntervalMs(Math.round(60000 / base));
      pushSample(base);
    }, 1500);
  }, [pushSample]);

  return {
    supported,
    status,
    deviceName,
    liveBpm,
    lastUpdated,
    contactDetected,
    rrIntervalMs,
    history,
    error,
    connectBLE,
    startDemoStream,
    disconnect,
  };
}
