<script setup lang="ts">
const { experiment, t } = useExperiment()
const id = useId()
</script>

<template>
  <figure class="relative mx-auto w-full max-w-[590px] lg:-mr-5 lg:w-[calc(100%+1.25rem)]">
    <svg viewBox="0 0 600 610" class="h-auto w-full" role="img" aria-label="Concept illustration: an existing smart scale, a proposed measurement view on a phone, and a generic fitness watch. Illustrative data, not a working integration.">
      <defs>
        <linearGradient :id="`${id}-metal`" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#65726d" /><stop offset=".45" stop-color="#283d35" /><stop offset="1" stop-color="#13271f" />
        </linearGradient>
        <linearGradient :id="`${id}-glass`" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#ffffff" /><stop offset="1" stop-color="#e0e9df" />
        </linearGradient>
        <linearGradient :id="`${id}-sensor`" x1="0" y1="0" x2="1" y2=".6">
          <stop stop-color="#b9c9bf" /><stop offset=".5" stop-color="#edf2eb" /><stop offset="1" stop-color="#9eb1a5" />
        </linearGradient>
        <filter :id="`${id}-shadow`" x="-35%" y="-25%" width="180%" height="180%">
          <feDropShadow dx="0" dy="14" stdDeviation="13" flood-color="#173f32" flood-opacity=".17" />
        </filter>
      </defs>

      <circle cx="318" cy="295" r="220" fill="#a4d5c6" />
      <circle cx="318" cy="295" r="253" fill="none" stroke="#d4e5da" stroke-dasharray="3 9" />
      <circle cx="90" cy="220" r="8" fill="#77b5a1" />
      <circle cx="485" cy="86" r="5" fill="#77b5a1" />
      <path d="M518 172v22m-11-11h22" stroke="#398b76" stroke-width="2.5" stroke-linecap="round" />
      <path d="M107 322c0-57 23-81 67-81m-10-8 12 8-12 8" fill="none" stroke="#2f7b67" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 7" />

      <!-- Original device shapes and illustrative UI, not a manufacturer screenshot. -->
      <g :filter="`url(#${id}-shadow)`" transform="rotate(5 325 258)">
        <rect x="212" y="25" width="228" height="457" rx="35" :fill="`url(#${id}-metal)`" />
        <rect x="216" y="29" width="220" height="449" rx="32" fill="#182c24" stroke="#91a196" stroke-width="1" />
        <rect x="223" y="36" width="206" height="435" rx="26" fill="#fbfcf8" />
        <rect x="286" y="44" width="80" height="18" rx="9" fill="#182c24" />
        <circle cx="350" cy="53" r="3" fill="#3c5449" />
        <rect x="209" y="118" width="3" height="37" rx="1.5" fill="#52665a" />
        <rect x="440" y="132" width="3" height="51" rx="1.5" fill="#52665a" />
        <text x="240" y="94" fill="#243b33" font-size="16" font-weight="650">{{ experiment.product.name }}</text>
        <text x="240" y="114" fill="#62766a" font-size="10">YOUR MEASUREMENTS · CONCEPT</text>

        <circle cx="326" cy="208" r="65" fill="none" stroke="#e1ede4" stroke-width="6" />
        <path d="M326 143a65 65 0 1 1-59 92" fill="none" stroke="#0f766e" stroke-width="6" stroke-linecap="round" />
        <text x="326" y="188" text-anchor="middle" fill="#51665c" font-size="11">Weight</text>
        <text x="326" y="225" text-anchor="middle" fill="#243b33" font-size="38" font-weight="600" letter-spacing="-2">78.4<tspan font-size="14" letter-spacing="0"> kg</tspan></text>
        <text x="326" y="246" text-anchor="middle" fill="#62766a" font-size="10">Illustrative measurement</text>

        <rect x="238" y="294" width="82" height="58" rx="12" fill="#eaf1e9" />
        <rect x="330" y="294" width="82" height="58" rx="12" fill="#eaf1e9" />
        <text x="249" y="314" fill="#51665c" font-size="10">Body fat</text>
        <text x="249" y="336" fill="#243b33" font-size="19" font-weight="600">18.2<tspan font-size="11"> %</tspan></text>
        <text x="341" y="314" fill="#51665c" font-size="10">Muscle</text>
        <text x="341" y="336" fill="#243b33" font-size="19" font-weight="600">61.0<tspan font-size="11"> kg</tspan></text>
        <text x="239" y="377" fill="#51665c" font-size="10">A little more perspective.</text>
        <path d="M242 407l18-6 15 3 19-14 17 7 15-12 17 4 17-11 16 6 19-16 13 3" fill="none" stroke="#0f766e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="408" cy="371" r="3.5" fill="#0f766e" />
        <rect x="293" y="453" width="66" height="4" rx="2" fill="#243b33" />
      </g>

      <g transform="rotate(-10 150 458)" :filter="`url(#${id}-shadow)`">
        <rect x="33" y="377" width="222" height="180" rx="29" fill="#b9c9bc" />
        <rect x="30" y="369" width="222" height="180" rx="29" :fill="`url(#${id}-glass)`" stroke="#ffffff" stroke-width="2" />
        <rect x="48" y="387" width="41" height="52" rx="14" :fill="`url(#${id}-sensor)`" />
        <rect x="194" y="387" width="41" height="52" rx="14" :fill="`url(#${id}-sensor)`" />
        <rect x="48" y="474" width="41" height="52" rx="14" :fill="`url(#${id}-sensor)`" />
        <rect x="194" y="474" width="41" height="52" rx="14" :fill="`url(#${id}-sensor)`" />
        <rect x="97" y="391" width="88" height="42" rx="8" fill="#d4e2d3" />
        <text x="141" y="419" text-anchor="middle" fill="#344b42" font-size="25" font-weight="500">78.4<tspan font-size="10"> kg</tspan></text>
        <text x="141" y="483" text-anchor="middle" fill="#51665c" font-size="11" letter-spacing="1.5">YOUR SCALE</text>
        <circle cx="141" cy="504" r="3" fill="#9ab2a2" />
      </g>

      <g transform="rotate(10 475 430)" :filter="`url(#${id}-shadow)`">
        <rect x="440" y="295" width="73" height="261" rx="22" fill="#243b33" />
        <path d="M451 306v238m50-238v238" stroke="#3b5146" stroke-width="2" />
        <path d="M465 520h22m-22 9h22m-22 9h22" stroke="#12251d" stroke-width="4" stroke-linecap="round" />
        <rect x="545" y="398" width="8" height="21" rx="3" fill="#52665a" />
        <circle cx="477" cy="423" r="77" :fill="`url(#${id}-metal)`" stroke="#83968a" stroke-width="1.5" />
        <circle cx="477" cy="423" r="69" fill="#0b2119" stroke="#142d22" stroke-width="4" />
        <circle cx="477" cy="423" r="59" fill="none" stroke="#295143" stroke-width="3" />
        <path d="M477 364a59 59 0 1 1-56 77" fill="none" stroke="#73ceb0" stroke-width="3" stroke-linecap="round" />
        <text x="477" y="399" text-anchor="middle" fill="#94ccb6" font-size="9" letter-spacing="1.5">YOUR PROGRESS</text>
        <text x="477" y="433" text-anchor="middle" fill="#f3f6f1" font-size="30" font-weight="500">78.4</text>
        <text x="477" y="451" text-anchor="middle" fill="#b8d3c4" font-size="11">kg · concept</text>
      </g>
      <circle cx="320" cy="551" r="6" fill="#77b5a1" />
    </svg>
    <figcaption class="-mt-3 px-5 text-center text-xs leading-5 text-slate-600">{{ t(experiment.hero.visualCaption) }}</figcaption>
  </figure>
</template>
