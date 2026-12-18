import type { WeatherCondition } from '../types';

const SUN = '#FBBF24';
const CLOUD = '#F8FAFC';
const RAIN = '#38BDF8';

function SunRays() {
  return (
    <path
      d="M18 6V3M18 33V30M6 18H3M33 18H30M9.5 9.5L7.4 7.4M26.5 26.5L28.6 28.6M26.5 9.5L28.6 7.4"
      stroke={SUN}
      strokeWidth="2"
      strokeLinecap="round"
    />
  );
}

function CloudShape({ y = 0, opacity = 1 }: { y?: number; opacity?: number }) {
  return (
    <g transform={`translate(0 ${y})`} opacity={opacity}>
      <path
        d="M16 36H36C39.3137 36 42 33.3137 42 30C42 26.8639 39.5924 24.2898 36.5231 24.0226C35.4218 20.5311 32.1558 18 28.3 18C23.5504 18 19.7 21.8504 19.7 26.6C19.7 26.7429 19.7035 26.885 19.7104 27.0262C17.5687 27.4932 16 29.4018 16 31.68C16 34.0659 17.9341 36 20.32 36Z"
        fill={CLOUD}
      />
    </g>
  );
}

export function WeatherIcon({ condition }: { condition: WeatherCondition }) {
  switch (condition) {
    case 'clear':
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="9" fill={SUN} />
          <path
            d="M24 6V3M24 45V42M6 24H3M45 24H42M11.3 11.3L9.2 9.2M38.8 38.8L36.7 36.7M36.7 11.3L38.8 9.2M9.2 38.8L11.3 36.7"
            stroke={SUN}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'partly-cloudy':
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="8" fill={SUN} />
          <SunRays />
          <CloudShape />
        </svg>
      );
    case 'cloudy':
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <CloudShape y={-4} opacity={0.35} />
          <CloudShape y={4} />
        </svg>
      );
    case 'fog':
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <CloudShape y={-4} />
          <path
            d="M9 36H39M13 41H35M17 46H31"
            stroke="#94A3B8"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      );
    case 'rain':
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <CloudShape y={-5} />
          <path
            d="M16 37L13 44M24 37L21 44M32 37L29 44"
            stroke={RAIN}
            strokeWidth="2.5"
            strokeLinecap="square"
          />
        </svg>
      );
    case 'snow':
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <CloudShape y={-5} />
          <g fill={RAIN}>
            <circle cx="14" cy="39" r="2" />
            <circle cx="24" cy="43" r="2" />
            <circle cx="34" cy="39" r="2" />
          </g>
        </svg>
      );
    case 'thunder':
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <CloudShape y={-6} />
          <polygon points="26,33 18,43 25,43 22,48 33,37 26,37" fill={SUN} />
        </svg>
      );
    default:
      return (
        <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <CloudShape y={2} />
        </svg>
      );
  }
}
