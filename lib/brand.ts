export const markBox = { width: 782, height: 156 };
export const slashOutline =
  "M567 7Q568 5 571 5H602Q605 5 603 9L552 148Q551 151 548 151H515Q513 151 514 148Z";

const silverLetters = [
  {
    x: 0,
    d: "M28 21H94Q118 21 118 45V57Q118 70 108 75Q122 82 122 97V112Q122 136 98 136H9ZM47 44L43 65H86Q92 65 92 59V50Q92 44 86 44ZM39 87L34 113H90Q96 113 96 107V93Q96 87 90 87Z",
  },
  {
    x: 8,
    d: "M135 21H162L149 99Q147 110 158 110H197Q207 110 209 100L223 21H250L235 106Q230 136 199 136H153Q119 136 124 106Z",
  },
  { x: 10, d: "M269 21H296L276 136H249Z" },
  { x: 14, d: "M312 21H339L324 110H392L387 136H292Z" },
  {
    x: 15,
    d: "M420 21H480Q513 21 508 54L500 103Q494 136 461 136H400ZM442 47L431 110H460Q474 110 477 96L483 60Q486 47 473 47Z",
  },
];

const blueDigits = [
  { x: 51, d: "M554 46L583 21H605L585 136H558L573 52L550 67Z" },
  {
    x: 51,
    d: "M619 21H720L716 45H641L637 66H689Q715 66 710 92L707 111Q703 136 677 136H601L605 112H675Q681 112 682 106L684 96Q685 90 679 90H608Z",
  },
];

const slash = [{ x: 0, d: slashOutline }];

function paths(glyphs: typeof silverLetters, attributes = "") {
  return glyphs
    .map(
      ({ x, d }) =>
        `<path d="${d}" transform="translate(${x} 0)" fill-rule="evenodd" clip-rule="evenodd" ${attributes}/>`,
    )
    .join("");
}

function metal(glyphs: typeof silverLetters, color: "silver" | "blue") {
  return `<g transform="translate(0 1.8)" fill="#162132">${paths(glyphs)}</g>
    ${paths(glyphs, `fill="url(#${color})" stroke="url(#bevel)" stroke-width=".95"`)}`;
}

const svgGradients = `
<linearGradient id="silver" gradientUnits="userSpaceOnUse" x1="0" y1="13" x2="0" y2="145">
  <stop stop-color="#f8fcff"/><stop offset=".19" stop-color="#cdd9e6"/><stop offset=".41" stop-color="#edf4fa"/>
  <stop offset=".48" stop-color="#a9b7ca"/><stop offset=".55" stop-color="#788ba3"/><stop offset=".77" stop-color="#c5d0dc"/><stop offset="1" stop-color="#8e9db1"/>
</linearGradient>
<linearGradient id="blue" gradientUnits="userSpaceOnUse" x1="0" y1="16" x2="6" y2="142">
  <stop stop-color="#eff8ff"/><stop offset=".22" stop-color="#8db9f7"/><stop offset=".41" stop-color="#c9e0ff"/>
  <stop offset=".49" stop-color="#7498ce"/><stop offset=".55" stop-color="#42669f"/><stop offset=".79" stop-color="#83aeea"/><stop offset="1" stop-color="#5c86ca"/>
</linearGradient>
<linearGradient id="bevel" gradientUnits="userSpaceOnUse" x1="0" y1="5" x2="0" y2="151">
  <stop stop-color="#fff"/><stop offset=".48" stop-color="#b1c4d8"/><stop offset=".57" stop-color="#50617b"/><stop offset="1" stop-color="#e1eaf8"/>
</linearGradient>
<linearGradient id="sweep"><stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="white" stop-opacity=".55"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<clipPath id="mark-clip">${paths([...silverLetters, ...slash, ...blueDigits])}</clipPath>
<clipPath id="slash-clip">${paths(slash)}</clipPath>
<filter id="ignition-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>`;

export function markArtwork(animated = false) {
  const tracing = animated
    ? `
    <path id="ignition-path" d="${slashOutline}" fill="none" stroke="#86bfff" stroke-width="1.5" stroke-linecap="round" opacity="0"/>
    <g id="ignition-point" opacity="0"><circle r="9" fill="#438dff" filter="url(#ignition-glow)"/><circle r="2.8" fill="#f5fcff"/></g>`
    : "";
  const sweep = animated
    ? `<g clip-path="url(#mark-clip)"><path class="mark-sweep" d="M0 0H91L48 156H-43Z" fill="url(#sweep)" opacity="0"/></g>`
    : "";
  const slashSweep = animated
    ? `<g clip-path="url(#slash-clip)"><path class="slash-sweep" d="M480 0H542L482 156H420Z" fill="url(#sweep)" opacity="0"/></g>`
    : "";

  return `<defs>${svgGradients}</defs>
    <g class="mark-silver">${metal(silverLetters, "silver")}</g>
    <g class="mark-slash">${metal(slash, "silver")}${slashSweep}</g>
    <g class="mark-blue">${metal(blueDigits, "blue")}</g>
    ${tracing}${sweep}`;
}

export function markSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${markBox.width}" height="${markBox.height}" viewBox="0 0 ${markBox.width} ${markBox.height}">${markArtwork()}</svg>`;
}
