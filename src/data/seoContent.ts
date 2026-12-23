export const BASE_SITE_URL = 'https://devicecheckkit.examphotokit.workers.dev/';
export const SITE_NAME = 'DeviceCheckKit';
export const SITE_TAGLINE = 'Speaker Water Ejector, Dead Pixel Test, Mic & 120Hz Screen Checker 2027';
export const SUPPORT_EMAIL = 'support@devicecheckkit.in';

export type ToolSlug =
  | 'water-eject'
  | 'screen-test'
  | 'mic-audio-test'
  | 'hz-test'
  | 'key-mouse-test';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface ToolSeoData {
  slug: ToolSlug;
  navLabel: string;
  shortTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  metaTitle: string;
  metaDescription: string;
  guideTitle: string;
  guideSections: GuideSection[];
  checklistTitle: string;
  checklistItems: string[];
  faqs: FaqItem[];
}

export const TOOL_ORDER: ToolSlug[] = [
  'water-eject',
  'screen-test',
  'mic-audio-test',
  'hz-test',
  'key-mouse-test',
];

export const DEFAULT_TOOL: ToolSlug = 'water-eject';

export function isValidToolSlug(value: string | null): value is ToolSlug {
  return value !== null && TOOL_ORDER.includes(value as ToolSlug);
}

export const TOOLS_DATA: Record<ToolSlug, ToolSeoData> = {
  'water-eject': {
    slug: 'water-eject',
    navLabel: 'Water Eject',
    shortTitle: 'Speaker Water Ejector',
    heroTitle: 'Speaker Water Ejector & Dust Cleaner',
    heroSubtitle:
      'Generate calibrated 165Hz–200Hz acoustic sine waves or a 100Hz–300Hz deep sweep directly inside your browser to push trapped water droplets and fine lint out of phone speaker grilles.',
    metaTitle: 'Speaker Water Ejector (165Hz) & Dust Cleaner 2027 – DeviceCheckKit',
    metaDescription:
      'Remove water from muffled phone speakers with our 165Hz–200Hz Web Audio sine wave generator and 100Hz–300Hz deep sweep. 100% free and browser-local.',
    guideTitle: 'How to Safely Eject Water and Dust From Phone Speakers',
    guideSections: [
      {
        heading: 'Why 165Hz Acoustic Waves Clear Trapped Moisture',
        paragraphs: [
          'Modern waterproof smartphones rely on tightly woven hydrophobic acoustic mesh behind the speaker grille. While this barrier stops water from flooding internal circuit boards, surface tension often traps tiny droplets right inside the narrow port channels. The result is muffled, crackly, or abnormally quiet audio during calls and media playback.',
          'A sustained low-frequency sine wave around 165Hz to 200Hz drives the miniature speaker diaphragm through its maximum safe mechanical excursion. Each outward push compresses the air column behind the mesh and acts like a miniature bellows, breaking droplet surface tension so gravity can draw moisture outward. The Deep Sweep mode scans continuously between 100Hz and 300Hz, targeting the exact resonant frequency of different handset enclosures from compact phones to larger tablets.',
        ],
      },
      {
        heading: 'Step-by-Step Recovery & Safety Tips',
        paragraphs: [
          'Before starting the 60-second cycle, unplug any charging cables, remove thick protective cases that cover the speaker vent, and wipe away visible external moisture with a lint-free cloth. Raise your device media volume to 100% so the acoustic driver reaches full displacement, then place the phone flat with the affected speaker angled slightly downward over a dry paper towel or microfiber cloth.',
          'Never insert sharp metal pins, toothpicks, or compressed air nozzles into the speaker slit—high-pressure jets can rupture the waterproof membrane permanently. Avoid rice as well; fine starch dust enters ports and absorbs moisture into a sticky residue. If the sound remains slightly muted after one round, run a second Deep Sweep cycle and let the handset air-dry in a ventilated room for several hours.',
        ],
      },
    ],
    checklistTitle: 'Post-Splash Inspection Checklist',
    checklistItems: [
      'Unplug USB-C or Lightning cables before activating the sound wave.',
      'Disable Bluetooth so audio plays strictly from the built-in speaker.',
      'Hold the bottom speaker grille tilted downward during the 60-second timer.',
      'Dab away ejected droplets on the mesh with a dry cloth between cycles.',
      'Verify voice clarity afterward using the Mic & Stereo Audio tool.',
    ],
    faqs: [
      {
        question: 'Does the 165Hz water ejector sound actually work on Android and iPhone?',
        answer:
          'Yes. The principle matches the built-in Water Lock eject chime found on smartwatches. Playing a high-excursion low-frequency sine wave at full volume vibrates air inside the speaker cavity to push trapped surface droplets out through the grille.',
      },
      {
        question: 'Is it safe to run the 60-second tone at 100% volume?',
        answer:
          'Yes for normal undamaged speakers. Pure sine waves between 100Hz and 300Hz stay well within standard smartphone driver limits when played briefly. If you hear harsh rattling or distortion after a heavy drop, stop immediately and inspect the hardware.',
      },
      {
        question: 'When should I use Deep Sweep (100Hz–300Hz) instead of fixed 165Hz?',
        answer:
          'Start with the calibrated 165Hz tone first for typical bottom-firing phone speakers. Switch to Deep Sweep (100Hz–300Hz) if droplets are stuck inside a dual earpiece speaker, tablet grille, or smartwatch vent that resonates at a slightly higher or lower frequency.',
      },
      {
        question: 'Can this tool help remove dry pocket dust as well as water?',
        answer:
          'It can help loosen light surface lint resting on top of the acoustic mesh while held face-down, though compacted grease or oily debris usually requires gentle brushing with a clean, dry soft-bristle brush.',
      },
    ],
  },
  'screen-test': {
    slug: 'screen-test',
    navLabel: 'Screen Test',
    shortTitle: 'Dead Pixel & Touch Tester',
    heroTitle: 'Dead Pixel, AMOLED Burn-In & Touch Screen Tester',
    heroSubtitle:
      'Inspect displays for dead pixels, stuck sub-pixels, OLED grey uniformity bands, and unresponsive touch zones using true fullscreen solid colors and a multi-touch drag matrix.',
    metaTitle: 'Dead Pixel Test, AMOLED Burn-In & Touch Grid 2027 – DeviceCheckKit',
    metaDescription:
      'Run a fullscreen dead pixel test with Pure Red, Green, Blue, White, Black, and 50% Grey OLED uniformity checks plus an interactive touch grid matrix.',
    guideTitle: 'How to Inspect a New or Used Smartphone Display Before Buying',
    guideSections: [
      {
        heading: 'Spotting Dead Pixels, Stuck Sub-Pixels, and Burn-In',
        paragraphs: [
          'Every pixel on an LCD or AMOLED panel combines red, green, and blue sub-pixels. Cycling across Pure Red, Pure Green, and Pure Blue isolates each sub-pixel channel individually: a permanently black speck on a solid color indicates a dead sub-pixel, while a tiny bright pinprick that stays illuminated on Pure Black indicates a stuck pixel. On Pure White, look closely for dim pressure spots, yellow edge tinting, or subtle backlight bleed along the bezel.',
          'For OLED and AMOLED screens, the 50% Grey uniformity slide is the single most revealing buyer test. Dim your room lights, lower screen brightness to roughly 20–30%, and examine the uniform grey field for ghosted status bar icons, keyboard outlines, navigation pills, or faint green/pink horizontal banding. Early burn-in often stays invisible on colorful wallpapers yet jumps out immediately on neutral mid-grey.',
        ],
      },
      {
        heading: 'Catching Dead Touch Zones With the Interactive Matrix',
        paragraphs: [
          'After verifying visual quality, switch to the fullscreen Touch Grid Tester. Slowly drag one finger across every row, column, and corner—especially along the narrow side edges where cracked glass or cheap aftermarket screen replacements frequently lose digitizer sensitivity. A healthy touch panel fills every square continuously without skipping cells or breaking your drag line prematurely.',
          'Always wipe smudges and oily fingerprints off the glass before starting, because specks of dust can mimic dead pixels at arm’s length. Remember to tap gently with two or three fingers simultaneously to confirm multi-touch registration reads more than one active contact point.',
        ],
      },
    ],
    checklistTitle: 'Second-Hand Screen Buyer Checklist',
    checklistItems: [
      'Clean the glass with a microfiber cloth before checking for dead pixels.',
      'Set brightness to 100% for Red, Green, Blue, White, and Black slides.',
      'Lower brightness to 25% in a dim room when inspecting 50% Grey for OLED burn-in.',
      'Drag your finger steadily along all four edges in the Touch Grid Tester.',
      'Verify multi-touch count jumps when placing two or more fingers on the grid.',
    ],
    faqs: [
      {
        question: 'What is the difference between a dead pixel and a stuck pixel?',
        answer:
          'A dead pixel stays permanently black across Pure Red, Green, Blue, and White screens because its sub-pixels receive no power. A stuck pixel stays frozen in one bright color—often visible against a Pure Black background.',
      },
      {
        question: 'Why is 50% Grey included for AMOLED burn-in checks?',
        answer:
          'Uneven OLED pixel wear and grey-uniformity tinting are hardest to spot on saturated colors or pure black (where pixels are fully off). A neutral 50% Grey fill drives all sub-pixels equally at mid-luminance, exposing ghosted keyboards and status bars immediately.',
      },
      {
        question: 'How do I navigate and exit the fullscreen color test?',
        answer:
          'Tap anywhere on the screen or press Spacebar and Arrow keys to cycle through colors. Press Escape on a keyboard or tap the subtle Exit button in the top corner to return to the dashboard.',
      },
      {
        question: 'Does the touch screen test send my tap coordinates anywhere?',
        answer:
          'No. All pointer and touch grid checks execute exclusively in local browser memory with zero network transmission.',
      },
    ],
  },
  'mic-audio-test': {
    slug: 'mic-audio-test',
    navLabel: 'Mic & Audio',
    shortTitle: 'Mic & Stereo Audio Tester',
    heroTitle: 'Microphone Echo Loopback & Stereo Earphone Tester',
    heroSubtitle:
      'Test live microphone input levels, record a 5-second local voice playback check, enable optional echo loopback, and verify left/right stereo balance plus 60Hz sub-bass.',
    metaTitle: 'Online Mic Test, Echo Loopback & Stereo Check 2027 – DeviceCheckKit',
    metaDescription:
      'Check your microphone locally with a live level meter, 5-second voice playback, optional echo loopback, left/right stereo panner, and 60Hz bass test.',
    guideTitle: 'How to Verify Microphone Clarity and Earphone Channels Before a Call',
    guideSections: [
      {
        heading: 'Testing Live Input Levels and Real Voice Playback',
        paragraphs: [
          'A crackling conference call or muffled voice memo usually stems from either a blocked bottom microphone pinhole, aggressive operating-system noise suppression, or an incorrect browser input device selection. When you start the live mic monitor, speak at your normal conversational distance and confirm the level bar rises smoothly into the mid-to-upper active range without flatlining at maximum clipping.',
          'Raw level bars cannot always reveal distortion, hiss, or robotic Bluetooth compression. Use the 5-second local Voice Record & Playback tool to capture a quick spoken sentence and hear exactly how colleagues or clients perceive your voice. Because recordings are stored only inside temporary browser memory as a local object URL and cleared when you reset or close the tab, your audio never leaves your device.',
        ],
      },
      {
        heading: 'Diagnosing Stereo Earbuds, Reversed Channels, and Sub-Bass',
        paragraphs: [
          'For wired or wireless headphones, run the Left Channel and Right Channel buttons individually. Each test routes a clean stereo-panned chime strictly to one side using the Web Audio StereoPannerNode. If audio bleeds weakly into the opposite ear, check for mono accessibility settings inside your phone or laptop OS. If left and right sound swapped, reverse your earbuds or inspect a faulty replacement cable.',
          'Finish with the 60Hz Sub-Bass check to verify low-end driver sealing and detect loose diaphragm buzzing before returning or purchasing secondhand earphones.',
        ],
      },
    ],
    checklistTitle: 'Audio Call & Earbud Readiness Checks',
    checklistItems: [
      'Always wear headphones before enabling Live Echo Loopback to avoid feedback howl.',
      'Speak 15–20 cm from your microphone and confirm peaks stay clear of clipping.',
      'Play back the 5-second recording to listen for static, wind hum, or muted bass.',
      'Disable Mono Audio in system accessibility settings before testing Left/Right channels.',
      'Check Bluetooth earphones at low-to-medium volume first during the 60Hz bass tone.',
    ],
    faqs: [
      {
        question: 'Is my microphone recording uploaded to any server?',
        answer:
          'Never. DeviceCheckKit runs 100% client-side with zero backend. Both the live analyser meter and the 5-second voice playback stay completely inside your browser RAM and vanish when cleared or when you leave the page.',
      },
      {
        question: 'Why does Echo Loopback warn me to wear headphones?',
        answer:
          'Routing live microphone audio straight back through open laptop or phone speakers creates a loud closed acoustic feedback loop. Wearing headphones keeps the playback isolated from the mic capsule.',
      },
      {
        question: 'Both earbuds play sound when I click Test Left Channel—why?',
        answer:
          'Your operating system likely has Mono Audio enabled in Accessibility settings, or a worn TRRS headphone jack is bridging the left and right contact rings. Test with another headset or disable Mono Audio to verify.',
      },
      {
        question: 'Why can’t I hear the 60Hz sub-bass tone on tiny phone speakers?',
        answer:
          'Most miniature smartphone speakers roll off sharply below 100Hz–150Hz. Use in-ear monitors, over-ear headphones, or external speakers with bass drivers to judge the 60Hz test accurately.',
      },
    ],
  },
  'hz-test': {
    slug: 'hz-test',
    navLabel: 'Refresh Rate',
    shortTitle: 'Refresh Rate (Hz) Checker',
    heroTitle: 'Screen Refresh Rate (Hz) & FPS Checker',
    heroSubtitle:
      'Measure your display’s real-time refresh rate (60Hz, 90Hz, 120Hz, 144Hz+) using calibrated requestAnimationFrame timing and compare motion smoothness side by side against 30 FPS.',
    metaTitle: 'Screen Refresh Rate (Hz) & 120Hz FPS Test 2027 – DeviceCheckKit',
    metaDescription:
      'Test your phone or monitor refresh rate live (60Hz, 90Hz, 120Hz, 144Hz+) with real-time frame-time graphing and a visual 30 FPS motion comparison bar.',
    guideTitle: 'How to Confirm Your 120Hz or 144Hz Display Is Actually Active',
    guideSections: [
      {
        heading: 'Why Many High-Refresh Phones and Monitors Run Stuck at 60Hz',
        paragraphs: [
          'Buying a flagship smartphone advertised with 120Hz ProMotion or a gaming monitor rated for 144Hz does not guarantee the browser renders at full speed. Power-saving battery modes, outdated HDMI cables, incorrect operating-system display preferences, or adaptive LTPO throttling often silently clamp animation output down to 60Hz—or even 30Hz inside low-power browser tabs.',
          'Our live tester measures the exact millisecond interval between consecutive requestAnimationFrame callbacks and converts that stable frame cadence directly into Hertz (Hz). A true 60Hz panel draws one frame every 16.67ms, 90Hz every 11.11ms, 120Hz every 8.33ms, and 144Hz every 6.94ms. Watching the horizontal moving comparison tracks lets your eyes immediately confirm the sharper motion clarity of native refresh rate versus the 60 FPS and 30 FPS reference lanes.',
        ],
      },
      {
        heading: 'Troubleshooting Low Refresh Readings',
        paragraphs: [
          'If your 120Hz phone reports roughly 60Hz here, check Battery Saver / Low Power Mode first—both iOS and Android cap browser compositing at 60Hz whenever power saving is active. Next, confirm your Display setting is configured to High / Adaptive / 120Hz rather than Standard 60Hz. On Safari (iOS), note that older WebKit defaults sometimes cap requestAnimationFrame to 60fps unless the “Prefer Page Rendering Updates near 60fps” feature flag is turned off in Advanced Safari settings.',
          'On desktop computers, close heavy background video streams or extra GPU-intensive tabs, keep this window focused on the primary target monitor, and verify your display port or HDMI 2.0/2.1 cable bandwidth supports the full refresh rate at native resolution.',
        ],
      },
    ],
    checklistTitle: 'High-Refresh Rate Troubleshooting Steps',
    checklistItems: [
      'Disable Battery Saver or Low Power Mode before running the measurement.',
      'Close heavy background tabs so frame timing remains jitter-free.',
      'Keep the browser window visible on the exact display you are inspecting.',
      'Confirm OS display settings list 90Hz, 120Hz, or 144Hz instead of 60Hz.',
      'Check Safari Advanced Feature Flags if an iPhone Pro still reads 60Hz.',
    ],
    faqs: [
      {
        question: 'Why does my 120Hz phone show 60Hz in the browser?',
        answer:
          'Common causes include active Low Power / Battery Saver mode, screen smoothness set to Standard (60Hz), or browser-side frame caps such as Safari’s “Prefer Page Rendering Updates near 60fps” setting on iOS.',
      },
      {
        question: 'What is frame time in milliseconds (ms) and why does it matter?',
        answer:
          'Frame time measures the duration between two consecutive screen updates (1000 ÷ Hz). Lower frame time means lower visual latency and smoother scrolling: 60Hz is 16.67ms, 120Hz is 8.33ms, and 144Hz is 6.94ms.',
      },
      {
        question: 'Does adaptive LTPO refresh rate cause the readout to fluctuate?',
        answer:
          'Yes. Because this tool drives a continuous canvas animation, LTPO displays usually ramp up to maximum rate immediately, though brief background notifications or OS thermal limits can cause minor dips reflected on the jitter graph.',
      },
      {
        question: 'Why does the readout drop when I switch to another browser tab?',
        answer:
          'Browsers intentionally throttle requestAnimationFrame on inactive or minimized tabs to save battery life. Return to this tab and wait two seconds for the rolling median reading to stabilize.',
      },
    ],
  },
  'key-mouse-test': {
    slug: 'key-mouse-test',
    navLabel: 'Key & Mouse',
    shortTitle: 'Mouse & Keyboard Tester',
    heroTitle: 'Mouse Double-Click & Keyboard Ghosting Tester',
    heroSubtitle:
      'Detect failing mouse microswitches by flagging accidental clicks under 80ms apart, count Left/Middle/Right clicks, and verify keyboard rollover and stuck keys visually.',
    metaTitle: 'Mouse Double-Click & Keyboard Ghosting Test 2027 – DeviceCheckKit',
    metaDescription:
      'Detect faulty mouse switch double-clicks (<80ms) with Left/Middle/Right tracking and test simultaneous keyboard rollover (NKRO) with an interactive layout.',
    guideTitle: 'How to Diagnose Mouse Switch Bounce and Keyboard Ghosting',
    guideSections: [
      {
        heading: 'Catching Accidental Double-Clicks Under 80ms',
        paragraphs: [
          'The most common hardware failure on mechanical gaming mice and office trackpads is switch bounce, commonly known as accidental double-clicking. As the tiny copper leaf spring inside a microswitch oxidizes or fatigues, a single intentional press causes the metal contacts to vibrate briefly, firing two electrical signals milliseconds apart.',
          'Most humans cannot physically click the same mouse button twice intentionally faster than roughly 90 to 120 milliseconds. Our switch health pad measures the exact high-resolution delta between consecutive mousedown events on each button independently using performance.now(). Whenever two Left, Middle, or Right clicks register less than 80ms apart, the detector flags a confirmed double-click fault in real time—giving you clear proof for a warranty claim or microswitch replacement.',
        ],
      },
      {
        heading: 'Checking Dead Keys and Simultaneous Key Rollover (NKRO)',
        paragraphs: [
          'In the interactive keyboard section below the mouse pad, press every key individually to verify the keycap switches register reliably without skipping or chattering. Once confirmed, toggle or check your rollover count by holding several adjacent keys down together—such as W + A + Shift + Space + E—to test for keyboard ghosting.',
          'Inexpensive membrane keyboards frequently share matrix traces and cap out around 2-key to 6-key rollover, causing extra presses to drop silently during fast typing or gaming. Mechanical boards with full NKRO diodes allow all pressed keys to illuminate simultaneously without blocking.',
        ],
      },
    ],
    checklistTitle: 'Peripheral Health Verification Steps',
    checklistItems: [
      'Click steadily 30–50 times inside the mouse pad with natural pressure.',
      'Test Left, Middle (scroll wheel press), and Right buttons separately.',
      'Any event marked under 80ms is a strong indicator of microswitch bounce.',
      'Press keys across every keyboard row with Coverage Tracking enabled.',
      'Hold multiple keys simultaneously (e.g. Shift + W + D + Space) to measure rollover.',
    ],
    faqs: [
      {
        question: 'Why is 80 milliseconds the threshold for faulty double-clicks?',
        answer:
          'Typical deliberate human double-clicks sit around 130ms to 250ms apart, while even rapid butterfly clicking rarely drops consistently below 90ms on a single finger. Signals arriving under 80ms apart almost always originate from physical switch chatter.',
      },
      {
        question: 'Can a mouse double-click be fixed without replacing it?',
        answer:
          'Occasionally static buildup causes temporary chatter—unplugging the mouse and rapidly clicking the button 50 times or clearing dust can help briefly. Software debounce increases can also mask it, though persistent bounce requires a new microswitch or warranty swap.',
      },
      {
        question: 'What is keyboard ghosting and rollover (KRO)?',
        answer:
          'Rollover indicates how many simultaneous keys a keyboard can register at once. Ghosting occurs when pressing certain key combinations drops a keystroke or triggers an unpressed key due to shared electrical matrix wiring.',
      },
      {
        question: 'Why don’t system keys like Fn or PrintScreen always highlight in the browser?',
        answer:
          'Operating systems and laptop firmware often intercept hardware keys such as Fn, brightness controls, or OS shortcuts before web browsers receive a standard JavaScript keydown event.',
      },
    ],
  },
};

export function getCanonicalUrl(toolSlug: ToolSlug, hasExplicitParam: boolean): string {
  if (!hasExplicitParam && toolSlug === DEFAULT_TOOL) {
    return BASE_SITE_URL;
  }
  return `${BASE_SITE_URL}?tool=${toolSlug}`;
}
