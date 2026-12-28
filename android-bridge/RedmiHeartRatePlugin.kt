package com.dijinabiz.app

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Diji Nabız — Native Android Köprüsü (Arka kamera/flaş KULLANILMAZ).
 * - Ekran içi parmak izi doğrulama (BiometricPrompt)
 * - Donanımsal nabız sensörü dinleyici (Sensor.TYPE_HEART_RATE, destekleyen cihazlarda)
 * - Dokunsal geri bildirim (titreşim)
 */
@CapacitorPlugin(name = "RedmiHeartRate")
class RedmiHeartRatePlugin : Plugin(), SensorEventListener {

    private var sensorManager: SensorManager? = null
    private var heartRateSensor: Sensor? = null

    override fun load() {
        sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        heartRateSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_HEART_RATE)
    }

    @PluginMethod
    fun checkCapabilities(call: PluginCall) {
        val ret = JSObject()
        ret.put("hasHardwareHeartRateSensor", heartRateSensor != null)
        ret.put("cameraFlashUsed", false)
        ret.put("deviceManufacturer", Build.MANUFACTURER)
        ret.put("deviceModel", Build.MODEL)
        call.resolve(ret)
    }

    @PluginMethod
    fun startHeartRateListener(call: PluginCall) {
        val sensor = heartRateSensor
        if (sensor == null) {
            call.reject("Bu cihaz standart Android TYPE_HEART_RATE sensörü sunmuyor. Bluetooth akıllı saat veya ekran içi kalibrasyon modunu kullanın.")
            return
        }
        val started = sensorManager?.registerListener(
            this,
            sensor,
            SensorManager.SENSOR_DELAY_NORMAL
        ) ?: false
        val ret = JSObject()
        ret.put("listening", started)
        call.resolve(ret)
    }

    @PluginMethod
    fun stopHeartRateListener(call: PluginCall) {
        sensorManager?.unregisterListener(this)
        val ret = JSObject()
        ret.put("listening", false)
        call.resolve(ret)
    }

    @PluginMethod
    fun triggerFingerprintTouch(call: PluginCall) {
        val act = activity as? FragmentActivity
        if (act == null) {
            call.reject("Etkin Android aktivitesi bulunamadı.")
            return
        }
        val executor = ContextCompat.getMainExecutor(context)
        val promptInfo = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Diji Nabız — Parmak İzi Sensörü")
            .setSubtitle("Ölçüm için parmağınızı ekran içi parmak izi alanına yerleştirin")
            .setNegativeButtonText("İptal")
            .build()

        val biometricPrompt = BiometricPrompt(
            act,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    pulseHaptic()
                    val ret = JSObject()
                    ret.put("verified", true)
                    call.resolve(ret)
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    call.reject("Parmak izi doğrulaması tamamlanmadı: $errString")
                }
            }
        )

        act.runOnUiThread {
            biometricPrompt.authenticate(promptInfo)
        }
    }

    override fun onSensorChanged(event: SensorEvent?) {
        if (event?.sensor?.type == Sensor.TYPE_HEART_RATE && event.values.isNotEmpty()) {
            val bpm = event.values[0].toInt()
            if (bpm in 30..230) {
                val payload = JSObject()
                payload.put("bpm", bpm)
                payload.put("accuracy", event.accuracy)
                notifyListeners("heartRateUpdate", payload)
            }
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
        // Optional accuracy hook
    }

    private fun pulseHaptic() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
            vm.defaultVibrator.vibrate(VibrationEffect.createOneShot(25, VibrationEffect.DEFAULT_AMPLITUDE))
        } else {
            @Suppress("DEPRECATION")
            val v = context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createOneShot(25, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                v.vibrate(25)
            }
        }
    }
}
