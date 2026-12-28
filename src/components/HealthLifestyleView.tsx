import React from 'react';
import { AlertTriangle, Check, Droplets, Footprints, Moon, Coffee, Phone, User } from 'lucide-react';
import type { LifestyleLog, SaltLevel, UserProfile } from '../types';
import { DIET_TAGS, SYMPTOM_CATALOG } from '../data/defaults';

interface HealthLifestyleViewProps {
  selectedSymptoms: string[];
  onToggleSymptom: (id: string) => void;
  lifestyle: LifestyleLog;
  onChangeLifestyle: (next: LifestyleLog) => void;
  profile: UserProfile;
  onChangeProfile: (next: UserProfile) => void;
  onRequestAnalyze: () => void;
}

const SALT_OPTIONS: SaltLevel[] = ['Düşük', 'Orta', 'Yüksek'];

export const HealthLifestyleView: React.FC<HealthLifestyleViewProps> = ({
  selectedSymptoms,
  onToggleSymptom,
  lifestyle,
  onChangeLifestyle,
  profile,
  onChangeProfile,
  onRequestAnalyze,
}) => {
  const criticalSelected = SYMPTOM_CATALOG.filter(
    (s) => s.severity === 'critical' && selectedSymptoms.includes(s.id)
  );
  const criticalList = SYMPTOM_CATALOG.filter((s) => s.severity === 'critical');
  const otherList = SYMPTOM_CATALOG.filter((s) => s.severity !== 'critical');

  const toggleDietTag = (tag: string) => {
    const exists = lifestyle.dietTags.includes(tag);
    onChangeLifestyle({
      ...lifestyle,
      dietTags: exists
        ? lifestyle.dietTags.filter((t) => t !== tag)
        : [...lifestyle.dietTags, tag],
    });
  };

  return (
    <div className="space-y-6">
      {/* Critical symptom safety banner */}
      {criticalSelected.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red-900">
                Önemli Kalp Uyarısı: {criticalSelected.map((s) => s.label).join(', ')}
              </h3>
              <p className="text-sm text-red-800 mt-1 leading-relaxed">
                Bu belirtiler acil tıbbi değerlendirme gerektirebilir. Dinlenmeye geçin ve belirtiler sürüyorsa gecikmeden 112 Acil Çağrı Merkezi&apos;ni arayın.
              </p>
            </div>
          </div>
          <a
            href="tel:112"
            className="shrink-0 min-h-[44px] px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Phone className="w-4 h-4" />
            <span>112&apos;yi Ara</span>
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Belirti Kontrolü */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Belirti Kontrolü</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Şu an hissettiğiniz durumları işaretleyin
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {selectedSymptoms.length} seçili
            </span>
          </div>

          <div className="mt-4">
            <h3 className="text-xs font-semibold text-red-700 mb-2">Acil Dikkat Gerektirenler</h3>
            <div className="divide-y divide-slate-100">
              {criticalList.map((sym) => {
                const active = selectedSymptoms.includes(sym.id);
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => onToggleSymptom(sym.id)}
                    className={`w-full text-left py-3 px-2 rounded-xl flex items-start gap-3 transition-colors min-h-[56px] ${
                      active ? 'bg-red-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? 'bg-red-600 border-red-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-900">{sym.label}</span>
                      <span className="block text-xs text-slate-500 mt-0.5">{sym.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-600 mb-2">Günlük ve Genel Belirtiler</h3>
            <div className="divide-y divide-slate-100">
              {otherList.map((sym) => {
                const active = selectedSymptoms.includes(sym.id);
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => onToggleSymptom(sym.id)}
                    className={`w-full text-left py-3 px-2 rounded-xl flex items-start gap-3 transition-colors min-h-[56px] ${
                      active ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-900">{sym.label}</span>
                      <span className="block text-xs text-slate-500 mt-0.5">{sym.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right column: Yaşam & Diyet + Profil */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">Yaşam ve Diyet Takibi</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Günlük alışkanlıklarınız sağlık raporunuzu doğrudan şekillendirir
              </p>
            </div>

            {/* Water, Steps, Sleep, Caffeine quick steppers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
              {/* Water */}
              <div className="p-4 rounded-2xl bg-slate-50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                    <Droplets className="w-4 h-4 text-sky-600" />
                    Su Tüketimi
                  </span>
                  <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {(lifestyle.waterMl / 1000).toFixed(2)} L
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeLifestyle({ ...lifestyle, waterMl: Math.max(0, lifestyle.waterMl - 250) })
                    }
                    className="flex-1 min-h-[42px] rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    − 250 ml
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeLifestyle({ ...lifestyle, waterMl: lifestyle.waterMl + 250 })
                    }
                    className="flex-1 min-h-[42px] rounded-xl bg-slate-900 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                  >
                    + 250 ml
                  </button>
                </div>
              </div>

              {/* Caffeine */}
              <div className="p-4 rounded-2xl bg-slate-50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                    <Coffee className="w-4 h-4 text-amber-700" />
                    Kafein (Fincan)
                  </span>
                  <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {lifestyle.caffeineCups} fincan
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeLifestyle({
                        ...lifestyle,
                        caffeineCups: Math.max(0, lifestyle.caffeineCups - 1),
                      })
                    }
                    className="flex-1 min-h-[42px] rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    − 1
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeLifestyle({
                        ...lifestyle,
                        caffeineCups: Math.min(12, lifestyle.caffeineCups + 1),
                      })
                    }
                    className="flex-1 min-h-[42px] rounded-xl bg-slate-900 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                  >
                    + 1
                  </button>
                </div>
              </div>

              {/* Steps */}
              <label className="block p-4 rounded-2xl bg-slate-50">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Footprints className="w-4 h-4 text-emerald-600" />
                  Günlük Adım
                </span>
                <input
                  type="number"
                  min={0}
                  max={60000}
                  step={100}
                  value={lifestyle.steps}
                  onChange={(e) =>
                    onChangeLifestyle({ ...lifestyle, steps: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="mt-2 w-full min-h-[42px] rounded-xl bg-white border border-slate-200 px-3 font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:border-red-600"
                />
              </label>

              {/* Sleep */}
              <label className="block p-4 rounded-2xl bg-slate-50">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Moon className="w-4 h-4 text-indigo-600" />
                  Uyku Süresi (Saat)
                </span>
                <input
                  type="number"
                  min={0}
                  max={16}
                  step={0.5}
                  value={lifestyle.sleepHours}
                  onChange={(e) =>
                    onChangeLifestyle({
                      ...lifestyle,
                      sleepHours: Math.max(0, Math.min(16, Number(e.target.value) || 0)),
                    })
                  }
                  className="mt-2 w-full min-h-[42px] rounded-xl bg-white border border-slate-200 px-3 font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:border-red-600"
                />
              </label>
            </div>

            {/* Salt, Stress, Blood pressure, Weight */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-5 border-t border-slate-100">
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">Tuz Tüketimi</span>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                  {SALT_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onChangeLifestyle({ ...lifestyle, saltLevel: opt })}
                      className={`flex-1 py-2 text-xs font-medium rounded-lg min-h-[38px] transition-colors ${
                        lifestyle.saltLevel === opt
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-700">Stres Düzeyi</span>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {lifestyle.stressLevel} / 5
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={lifestyle.stressLevel}
                  onChange={(e) =>
                    onChangeLifestyle({ ...lifestyle, stressLevel: Number(e.target.value) })
                  }
                  className="w-full accent-red-600 h-10 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Büyük Tansiyon</span>
                  <input
                    type="number"
                    placeholder="120"
                    value={lifestyle.systolic ?? ''}
                    onChange={(e) =>
                      onChangeLifestyle({
                        ...lifestyle,
                        systolic: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono tabular-nums text-sm focus:outline-none focus:border-red-600"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Küçük Tansiyon</span>
                  <input
                    type="number"
                    placeholder="80"
                    value={lifestyle.diastolic ?? ''}
                    onChange={(e) =>
                      onChangeLifestyle({
                        ...lifestyle,
                        diastolic: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono tabular-nums text-sm focus:outline-none focus:border-red-600"
                  />
                </label>
              </div>

              <div className="flex items-end gap-3">
                <label className="flex-1 block">
                  <span className="text-xs font-medium text-slate-700">Kilo (kg)</span>
                  <input
                    type="number"
                    placeholder="72"
                    value={lifestyle.weightKg ?? ''}
                    onChange={(e) =>
                      onChangeLifestyle({
                        ...lifestyle,
                        weightKg: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono tabular-nums text-sm focus:outline-none focus:border-red-600"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onChangeLifestyle({ ...lifestyle, smoking: !lifestyle.smoking })}
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                    lifestyle.smoking
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {lifestyle.smoking ? 'Sigara: Var' : 'Sigara: Yok'}
                </button>
              </div>
            </div>

            {/* Diet preferences */}
            <div className="mt-5 pt-5 border-t border-slate-100">
              <span className="block text-xs font-medium text-slate-700 mb-2.5">
                Bugünkü Beslenme ve Diyet Seçimleri
              </span>
              <div className="flex flex-wrap gap-2">
                {DIET_TAGS.map((tag) => {
                  const active = lifestyle.dietTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleDietTag(tag)}
                      className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <label className="block mt-4">
                <span className="text-xs font-medium text-slate-700">Öğün ve Diyet Notları</span>
                <textarea
                  rows={2}
                  placeholder="Örn: Kahvaltıda yulaf, öğlen zeytinyağlı sebze, akşam ızgara balık..."
                  value={lifestyle.dietNotes}
                  onChange={(e) => onChangeLifestyle({ ...lifestyle, dietNotes: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-red-600 resize-none"
                />
              </label>
            </div>
          </section>

          {/* Compact profile card */}
          <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <User className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900">Kişisel Sağlık Profili</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <label className="block">
                <span className="text-xs text-slate-600">Ad Soyad</span>
                <input
                  type="text"
                  placeholder="İsteğe bağlı"
                  value={profile.name}
                  onChange={(e) => onChangeProfile({ ...profile, name: e.target.value })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-red-600"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-600">Yaş</span>
                <input
                  type="number"
                  min={10}
                  max={110}
                  value={profile.age}
                  onChange={(e) =>
                    onChangeProfile({ ...profile, age: Math.max(10, Number(e.target.value) || 30) })
                  }
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono tabular-nums text-sm focus:outline-none focus:border-red-600"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-600">Hedef İstirahat Nabzı</span>
                <input
                  type="number"
                  min={40}
                  max={110}
                  value={profile.restingGoal}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      restingGoal: Math.max(40, Number(e.target.value) || 65),
                    })
                  }
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono tabular-nums text-sm focus:outline-none focus:border-red-600"
                />
              </label>
            </div>
            <label className="block mt-3">
              <span className="text-xs text-slate-600">Bilinen durumlar / ilaçlar (isteğe bağlı)</span>
              <input
                type="text"
                placeholder="Örn: Yüksek tansiyon takibi, ailede kalp öyküsü..."
                value={profile.conditions}
                onChange={(e) => onChangeProfile({ ...profile, conditions: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-red-600"
              />
            </label>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onRequestAnalyze}
                className="px-6 py-3 min-h-[48px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
              >
                Bu Verilerle Analiz Yap
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
