export function Waves() {
  return (
    <svg className="wave" viewBox="0 0 900 230" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ribbon" x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="#b5a1ff" stopOpacity="0" />
          <stop offset=".22" stopColor="#ad95fc" stopOpacity=".55" />
          <stop offset=".51" stopColor="#845bfa" stopOpacity=".9" />
          <stop offset=".77" stopColor="#9478ff" />
          <stop offset="1" stopColor="#82baff" stopOpacity=".44" />
        </linearGradient>
        <linearGradient id="ribbon2">
          <stop stopColor="#ad9aff" stopOpacity="0" />
          <stop offset=".47" stopColor="#a3acfc" />
          <stop offset="1" stopColor="#cc94ff" />
        </linearGradient>
      </defs>
      {Array.from({ length: 36 }, (_, i) => (
        <path
          key={i}
          d={
            "M 0 " +
            (119 + i * 0.8) +
            " C 240 " +
            (210 - i * 2) +
            " 280 " +
            (-36 + i * 3.8) +
            " 483 " +
            (103 + i * 0.78) +
            " S 704 " +
            (-42 + i * 4.7) +
            " 935 " +
            (53 + i * 0.9)
          }
          stroke="url(#ribbon)"
          strokeWidth=".9"
          opacity={0.66 - i * 0.007}
        />
      ))}
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          d={
            "M 40 " +
            (146 - i * 0.75) +
            " C 230 " +
            (18 + i * 4.5) +
            " 401 " +
            (242 - i * 3) +
            " 540 " +
            (116 - i * 1.1) +
            " S 720 " +
            (12 + i * 3.9) +
            " 925 " +
            (110 - i * 0.15)
          }
          stroke="url(#ribbon2)"
          strokeWidth=".85"
          opacity={0.29 - i * 0.006}
        />
      ))}
    </svg>
  );
}
export function DocumentArt() {
  return (
    <svg
      className="documentArt"
      width="214"
      height="168"
      viewBox="0 0 214 168"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sheet" x1=".2" x2=".7" y2="1">
          <stop stopColor="white" />
          <stop offset=".58" stopColor="#f7f4ff" />
          <stop offset="1" stopColor="#e3d9ff" />
        </linearGradient>
        <linearGradient id="spark" x1=".1" y1=".1" x2=".8" y2=".85">
          <stop stopColor="#cdb9ff" />
          <stop offset=".33" stopColor="#ae89ff" />
          <stop offset=".67" stopColor="#8a54fb" />
          <stop offset="1" stopColor="#6230dd" />
        </linearGradient>
        <linearGradient id="lower" x1="0" x2="1" y2=".9">
          <stop stopColor="#efebff" />
          <stop offset="1" stopColor="#bfacff" />
        </linearGradient>
        <linearGradient id="line">
          <stop stopColor="#bda3ff" />
          <stop offset="1" stopColor="#d2c3ff" />
        </linearGradient>
        <radialGradient id="aura">
          <stop stopColor="#b794fc" stopOpacity=".3" />
          <stop offset="1" stopColor="#c4a8ff" stopOpacity="0" />
        </radialGradient>
        <filter id="soft" x="-.6" y="-.6" width="2.2" height="2.3">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <path
          id="star"
          d="M0 -31C4 -31 3 -16 11 -10C18 -3 30 -4 30 0C30 4 16 4 10 11C4 18 4 30 0 30C-4 30 -4 17 -11 10C-18 4 -30 4 -30 0C-30 -4 -17 -4 -10 -11C-4 -18 -4 -31 0 -31Z"
        />
      </defs>
      <ellipse cx="108" cy="83" rx="104" ry="83" fill="url(#aura)" />
      <ellipse cx="106" cy="140" rx="40" ry="4" fill="#9374f2" opacity=".21" filter="url(#soft)" />
      <rect
        x="62"
        y="34"
        width="76"
        height="94"
        rx="11"
        fill="url(#lower)"
        stroke="#cdbdff"
        transform="rotate(-12 100 80)"
      />
      <g transform="rotate(8 113 78)">
        <rect
          x="73"
          y="26"
          width="80"
          height="102"
          rx="12"
          fill="#7658de"
          opacity=".18"
          filter="url(#soft)"
        />
        <rect
          x="72"
          y="22"
          width="80"
          height="102"
          rx="12"
          fill="url(#sheet)"
          stroke="#c4abff"
          strokeWidth="1.4"
        />
        <rect x="74" y="24" width="76" height="98" rx="10" stroke="#fff" strokeWidth="1.6" opacity=".96" />
        <path
          d="M90 45h23M90 60h44M90 73h36M90 86h24M90 99h16"
          stroke="url(#line)"
          strokeLinecap="round"
          strokeWidth="5.8"
        />
      </g>
      <use
        href="#star"
        transform="translate(142 103) scale(1.09)"
        fill="#845cf8"
        filter="url(#soft)"
        opacity=".3"
      />
      <use
        href="#star"
        transform="translate(142 102) scale(1.09)"
        fill="url(#spark)"
        stroke="#fbfaff"
        strokeWidth="1.6"
      />
      <use href="#star" transform="translate(167 72) scale(.45)" fill="url(#spark)" />
      <use href="#star" transform="translate(47 50) scale(.42)" fill="url(#spark)" />
      <use href="#star" transform="translate(56 113) scale(.26)" fill="#a97bfa" />
      <g fill="#c5adff">
        <circle cx="33" cy="86" r="2.5" />
        <circle cx="167" cy="36" r="2.5" />
        <circle cx="184" cy="115" r="2.5" />
        <circle cx="60" cy="25" r="2" />
      </g>
    </svg>
  );
}
