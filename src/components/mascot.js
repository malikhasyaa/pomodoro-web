/**
 * Maskot SVG Reaktif "Tuni" — Teman Belajar FocusTune
 * Desain geometris biru unisex, ramah anak SD hingga mahasiswa.
 * Bereaksi otomatis terhadap:
 * - mode timer (focus / short_break / long_break)
 * - status berjalan / jeda / auto-pause PIR
 * - kondisi sensor (meja gelap LDR, udara pengap MQ-135, suhu panas DHT22)
 */

export function getMascotState(deviceState) {
  const { timer } = deviceState;

  if (timer.autoPaused) {
    return {
      mood: 'away',
      speech: 'Kamu lagi pergi ya? Timer dijeda dulu.',
    };
  }

  if (timer.mode !== 'focus') {
    return {
      mood: 'break',
      speech: timer.isRunning
        ? 'Waktunya rehat sejenak, tarik napas...'
        : 'Siap istirahat? Regangkan badan dulu!',
    };
  }

  if (timer.isRunning) {
    return {
      mood: 'focusing',
      speech: 'Mantap! Fokus pelan-pelan, pasti selesai.',
    };
  }

  return {
    mood: 'idle',
    speech: 'Siap belajar bareng Tuni hari ini?',
  };
}

export function renderMascotSvg(mood) {
  const isBreak = mood === 'break';
  const bodyColor = isBreak ? '#0D9488' : '#2563EB';
  const wingColor = isBreak ? '#0F766E' : '#1D4ED8';
  const highlightColor = isBreak ? '#5EEAD4' : '#93C5FD';
  const bellyColor = '#FFFFFF';
  const cheekColor = isBreak ? '#99F6E4' : '#BFDBFE';

  // Ekspresi mata & mulut sesuai mood
  let faceSvg = '';
  let accessorySvg = '';

  switch (mood) {
    case 'focusing':
      // Kacamata fokus bulat + headphone + senyum percaya diri
      faceSvg = `
        <circle cx="52" cy="68" r="4.2" fill="#0F172A" />
        <circle cx="78" cy="68" r="4.2" fill="#0F172A" />
        <circle cx="53.5" cy="66.5" r="1.4" fill="#FFFFFF" />
        <circle cx="79.5" cy="66.5" r="1.4" fill="#FFFFFF" />
        <path d="M59 77 Q65 82 71 77" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" fill="none" />
      `;
      accessorySvg = `
        <!-- Headphone Fokus -->
        <path d="M27 64 C27 36, 103 36, 103 64" stroke="#0F172A" stroke-width="4.5" stroke-linecap="round" fill="none" />
        <rect x="20" y="57" width="11" height="22" rx="5.5" fill="#F59E0B" stroke="#0F172A" stroke-width="2.5" />
        <rect x="99" y="57" width="11" height="22" rx="5.5" fill="#F59E0B" stroke="#0F172A" stroke-width="2.5" />
        <!-- Kacamata bulat -->
        <circle cx="52" cy="68" r="9.5" fill="rgba(255,255,255,0.22)" stroke="#0F172A" stroke-width="2.3" />
        <circle cx="78" cy="68" r="9.5" fill="rgba(255,255,255,0.22)" stroke="#0F172A" stroke-width="2.3" />
        <line x1="61.5" y1="68" x2="68.5" y2="68" stroke="#0F172A" stroke-width="2.3" />
      `;
      break;

    case 'break':
      // Mata terpejam rileks + cangkir hangat
      faceSvg = `
        <path d="M46 69 Q52 63 58 69" stroke="#0F172A" stroke-width="2.8" stroke-linecap="round" fill="none" />
        <path d="M72 69 Q78 63 84 69" stroke="#0F172A" stroke-width="2.8" stroke-linecap="round" fill="none" />
        <path d="M59 77 Q65 83 71 77" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" fill="none" />
      `;
      accessorySvg = `
        <!-- Bintang / kilau rileks -->
        <path d="M104 34 L106 39 L111 41 L106 43 L104 48 L102 43 L97 41 L102 39 Z" fill="#F59E0B" />
        <!-- Cangkir hangat -->
        <rect x="90" y="84" width="18" height="15" rx="4" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2" />
        <path d="M108 88 C114 88, 114 95, 108 95" stroke="#0F172A" stroke-width="2.2" fill="none" />
        <path d="M96 79 Q98 75 96 72" stroke="#0D9488" stroke-width="2" stroke-linecap="round" fill="none" />
        <path d="M102 79 Q104 75 102 72" stroke="#0D9488" stroke-width="2" stroke-linecap="round" fill="none" />
      `;
      break;

    case 'away':
      // Mata melirik penasaran + tanda tanya
      faceSvg = `
        <circle cx="55" cy="67" r="4" fill="#0F172A" />
        <circle cx="81" cy="67" r="4" fill="#0F172A" />
        <circle cx="56.2" cy="65.8" r="1.3" fill="#FFFFFF" />
        <circle cx="82.2" cy="65.8" r="1.3" fill="#FFFFFF" />
        <circle cx="65" cy="78" r="3" fill="#0F172A" />
      `;
      accessorySvg = `
        <circle cx="106" cy="36" r="13" fill="#FEF3C7" stroke="#D97706" stroke-width="2.2" />
        <text x="106" y="42" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="16" fill="#B45309">?</text>
      `;
      break;

    case 'dark':
      // Mata menyipit + ikon bohlam menyala
      faceSvg = `
        <circle cx="52" cy="68" r="4" fill="#0F172A" />
        <circle cx="78" cy="68" r="4" fill="#0F172A" />
        <path d="M60 79 Q65 76 70 79" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round" fill="none" />
      `;
      accessorySvg = `
        <!-- Ikon Bohlam -->
        <circle cx="105" cy="38" r="13" fill="#FEF3C7" stroke="#D97706" stroke-width="2.2" />
        <path d="M105 30 A5.5 5.5 0 0 0 101 39.5 V42 H109 V39.5 A5.5 5.5 0 0 0 105 30 Z" fill="#F59E0B" />
        <line x1="102" y1="45" x2="108" y2="45" stroke="#B45309" stroke-width="2" stroke-linecap="round" />
      `;
      break;

    case 'stuffy':
      // Mata sedikit lelah + ikon hembusan angin
      faceSvg = `
        <path d="M47 67 L57 69" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" />
        <path d="M83 67 L73 69" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" />
        <circle cx="52" cy="71" r="2.8" fill="#0F172A" />
        <circle cx="78" cy="71" r="2.8" fill="#0F172A" />
        <path d="M60 80 Q65 76 70 80" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round" fill="none" />
      `;
      accessorySvg = `
        <!-- Tetes keringat & angin -->
        <path d="M96 47 C96 47, 101 53, 101 56 A5 5 0 1 1 91 56 C91 53, 96 47, 96 47 Z" fill="#38BDF8" stroke="#0284C7" stroke-width="1.6" />
        <path d="M18 36 H34 A4 4 0 1 0 30 32" stroke="#D97706" stroke-width="2.4" stroke-linecap="round" fill="none" />
        <path d="M14 43 H28 A3.5 3.5 0 1 1 25 46.5" stroke="#D97706" stroke-width="2.4" stroke-linecap="round" fill="none" />
      `;
      break;

    default:
      // Idle ramah
      faceSvg = `
        <circle cx="52" cy="68" r="4.2" fill="#0F172A" />
        <circle cx="78" cy="68" r="4.2" fill="#0F172A" />
        <circle cx="53.6" cy="66.4" r="1.5" fill="#FFFFFF" />
        <circle cx="79.6" cy="66.4" r="1.5" fill="#FFFFFF" />
        <path d="M58 77 Q65 83 72 77" stroke="#0F172A" stroke-width="2.7" stroke-linecap="round" fill="none" />
      `;
      accessorySvg = `
        <circle cx="103" cy="36" r="4" fill="${highlightColor}" />
        <circle cx="26" cy="40" r="3" fill="${highlightColor}" />
      `;
      break;
  }

  return `
    <svg class="tuni-svg mood-${mood}" viewBox="0 0 130 124" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Bayangan lembut di bawah -->
      <ellipse cx="65" cy="114" rx="34" ry="6" fill="rgba(15, 23, 42, 0.08)" />

      <!-- Jambul kecil -->
      <path d="M58 29 C56 18, 67 16, 68 27 C72 19, 80 23, 74 31" fill="${bodyColor}" stroke="#0F172A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Sayap kiri & kanan -->
      <ellipse cx="29" cy="76" rx="11" ry="17" transform="rotate(14 29 76)" fill="${wingColor}" stroke="#0F172A" stroke-width="2.4" />
      <ellipse cx="101" cy="76" rx="11" ry="17" transform="rotate(-14 101 76)" fill="${wingColor}" stroke="#0F172A" stroke-width="2.4" />

      <!-- Badan bulat ramah -->
      <rect x="29" y="28" width="72" height="76" rx="36" fill="${bodyColor}" stroke="#0F172A" stroke-width="2.6" />

      <!-- Kilau lembut di atas kepala -->
      <path d="M44 40 Q65 32 86 40" stroke="${highlightColor}" stroke-width="3.2" stroke-linecap="round" opacity="0.65" />

      <!-- Area wajah & perut putih bersih -->
      <ellipse cx="65" cy="72" rx="27" ry="24" fill="${bellyColor}" />

      <!-- Pipi lembut -->
      <ellipse cx="44" cy="75" rx="4.8" ry="2.8" fill="${cheekColor}" />
      <ellipse cx="86" cy="75" rx="4.8" ry="2.8" fill="${cheekColor}" />

      <!-- Kaki kecil -->
      <path d="M53 103 V109 M49 109 H57" stroke="#F59E0B" stroke-width="3.2" stroke-linecap="round" />
      <path d="M77 103 V109 M73 109 H81" stroke="#F59E0B" stroke-width="3.2" stroke-linecap="round" />

      ${faceSvg}
      ${accessorySvg}
    </svg>
  `;
}
