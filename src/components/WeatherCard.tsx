import React, { useEffect, useState } from 'react';
import { CloudRain, Droplets, RefreshCw, Thermometer, Wind, AlertTriangle } from 'lucide-react';
import { fetchJabalpurWeather } from '../lib/weather';
import type { WeatherData } from '../types/database';
import { useLanguage } from '../i18n/LanguageContext';

export const WeatherCard: React.FC<{ lat?: number; lon?: number }> = ({ lat = 23.1815, lon = 79.9864 }) => {
  const { language } = useLanguage();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchJabalpurWeather(lat, lon);
      setWeather(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [lat, lon]);

  return (
    <div className="rounded-2xl bg-white border border-[#E8EDF4] shadow-card p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <CloudRain className="w-5 h-5 text-[#2878F0]" />
          <h3 className="font-display font-bold text-sm text-[#182438]">
            {language === 'hi' ? 'जबलपुर लाइव मौसम एवं वर्षा' : 'Jabalpur Live Weather & Rainfall'}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="text-xs text-[#64748B] hover:text-[#2878F0] inline-flex items-center gap-1"
          title={language === 'hi' ? 'रीफ्रेश करें' : 'Refresh'}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <div className="h-20 rounded-xl bg-[#F4F7FB] animate-pulse" />
      ) : error || !weather ? (
        <div className="rounded-xl bg-[#F4F7FB] p-3.5 text-xs text-[#64748B]">
          {language === 'hi'
            ? 'लाइव मौसम सेवा अभी उपलब्ध नहीं है। कोई काल्पनिक वर्षा चेतावनी प्रदर्शित नहीं की गई है।'
            : 'Live weather feed is currently unavailable. No fabricated rainfall warnings are displayed.'}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-display font-bold text-[#0B1730] flex items-center gap-1.5">
                <Thermometer className="w-5 h-5 text-[#2878F0]" />
                {weather.temperatureC}°C
              </div>
              <div className="text-xs font-medium text-[#64748B] mt-0.5">
                {language === 'hi' ? weather.conditionHi : weather.conditionEn}
              </div>
            </div>
            <div className="text-right text-xs text-[#64748B] space-y-1">
              <div className="flex items-center justify-end gap-1">
                <Droplets className="w-3.5 h-3.5 text-[#35C6D9]" />
                <span>{weather.rainMm} mm / {weather.humidityPct}%</span>
              </div>
              <div className="flex items-center justify-end gap-1">
                <Wind className="w-3.5 h-3.5 text-[#64748B]" />
                <span>{weather.windKmh} km/h</span>
              </div>
            </div>
          </div>

          {weather.isHeavyRain && (
            <div className="rounded-xl bg-[#E5484D]/10 border border-[#E5484D]/30 px-3 py-2 flex items-start gap-2 text-xs text-[#9E1C20]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {language === 'hi'
                  ? `लाइव मौसम डेटा के अनुसार भारी वर्षा / 24 घंटे में ${weather.next24hTotalRainMm} mm अनुमानित वर्षा।`
                  : `Live feed indicates heavy rain conditions (${weather.next24hTotalRainMm} mm projected in 24h).`}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-[#64748B] border-t border-[#E8EDF4] pt-2">
            <span>{weather.sourceName}</span>
            <span>
              {language === 'hi' ? '24घं वर्षा संभावना:' : '24h rain prob:'} {weather.next24hMaxRainProb}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
