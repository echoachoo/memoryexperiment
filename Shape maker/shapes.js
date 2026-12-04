"use strict";

// =============================================================================
// SHAPES  (standalone file: only the 4 shapes, their colors, and PNG export)
// Contains: COLORS, SHAPES, drawManualShape(), and the SHAPES EXPORT panel logic.
// Load it with the HTML in shapes.html. It does not need the Shape Builder task.
// =============================================================================

(() => {
  // ---- Colors and shapes (copied unchanged from shapebuilder.js) ----------
  const COLORS = [
    { name: "yellow", value: [255, 255, 0] },
    { name: "blue", value: [0, 0, 255] },
    { name: "red", value: [255, 0, 0] },
    { name: "green", value: [0, 255, 0] },
  ];
  const SHAPES = [
  {
    "name": "Louisiana",
    "points": [
      [
        0.2505116555857104,
        0.1455813953488372
      ],
      [
        0.7104186408464298,
        0.1455813953488372
      ],
      [
        0.6992558501487554,
        0.33758136128270344
      ],
      [
        0.618883706026299,
        0.5474420307957849
      ],
      [
        0.8533023106774619,
        0.5385116790061774
      ],
      [
        0.8823256346236827,
        0.6412093193586482
      ],
      [
        0.9716279602050781,
        0.6635349007539971
      ],
      [
        0.9649302176542061,
        0.7796279410428779
      ],
      [
        0.828744205208712,
        0.8934884572583576
      ],
      [
        0.6211163152650345,
        0.8108837038971657
      ],
      [
        0.38000001064566674,
        0.8600000851653343
      ],
      [
        0.26613953701285425,
        0.8555348666878635
      ],
      [
        0.29293025172033976,
        0.5920931935864826
      ],
      [
        0.2482790889296421,
        0.3353488372093023
      ]
    ]
  },
  {
    "name": "Florida ",
    "points": [
      [
        0.16344187536904978,
        0.2884651503452034
      ],
      [
        0.5653023617766625,
        0.27730235964752903
      ],
      [
        0.7193488223053688,
        0.47153484965479653
      ],
      [
        0.8131162811989009,
        0.7260466819585755
      ],
      [
        0.7952558331156886,
        0.9001860294785611
      ],
      [
        0.6791627928268078,
        0.8867907147074855
      ],
      [
        0.5876279431720113,
        0.7059534543059593
      ],
      [
        0.5697674950887991,
        0.5719999659338663
      ],
      [
        0.491627917622411,
        0.473767458893532
      ],
      [
        0.4425116215195767,
        0.39562792400981106
      ],
      [
        0.31525583311568856,
        0.38446513331213666
      ],
      [
        0.22818607419036158,
        0.45590701081031976
      ],
      [
        0.10316278856854105,
        0.3733023426144622
      ],
      [
        0,
        0.38893026662427327
      ],
      [
        0,
        0.2973953318041424
      ]
    ]
  },
  {
    "name": "Custom shape 3",
    "points": []
  },
  {
    "name": "Custom shape 4",
    "points": []
  }
];

  function rgb(color) {
    return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
  }

  // ---- drawManualShape (same drawing code as shapebuilder.js) --------------
  // The only difference: the last argument says which canvas context to draw on
  // (in the task it defaults to the task canvas).
  // size = shape size, x/y = draw origin, alpha = opacity, color = [r, g, b].
  function drawManualShape(points, x, y, size, alpha, color, targetCtx) {
    const c = targetCtx;
    c.save();

    // Set the shape's appearance.
    c.globalAlpha = alpha;
    c.fillStyle = rgb(color);
    c.strokeStyle = "#000";
    c.lineWidth = Math.max(2, size * 0.02);

    // Start drawing the outline.
    c.beginPath();

    // Connect the points. Change the scaling factor (2.1) to adjust the size
    // of the shape relative to the original size.
    points.forEach(([u, v], index) => {
      const px = x + (u - 0.5) * size * 2.1;
      const py = y + (v - 0.5) * size * 2.1;

      if (index === 0) {
        c.moveTo(px, py);
      } else {
        c.lineTo(px, py);
      }
    });

    // Close the outline and color it in.
    c.closePath();
    c.fill();
    c.stroke();

    c.restore();
  }

  // ===========================================================================
  // SHAPES EXPORT
  // Preview + PNG download for the 4 SHAPES x 4 COLORS (16 combinations).
  // Uses drawManualShape(), SHAPES and COLORS from above, drawing onto
  // its own off-screen canvases.
  // Needs the <section id="shapes-export"> panel in the HTML; if that panel
  // is missing, this function returns immediately and does nothing.
  // ===========================================================================
  function initShapesExport() {
    const root = document.getElementById("shapes-export");
    if (!root) return;

    const shapeSelect = document.getElementById("export-shape");
    const colorSelect = document.getElementById("export-color");
    const backgroundSelect = document.getElementById("export-background");
    const preview = document.getElementById("export-preview");
    const downloadButton = document.getElementById("export-download");
    const downloadAllButton = document.getElementById("export-download-all");
    const downloadZipButton = document.getElementById("export-download-zip");
    const statusText = document.getElementById("export-status");

    // ---- Settings you may want to change ----------------------------------
    const EXPORT_SIZE = 325;                 // output is 325 x 325 px
    const EXPORT_PADDING = 16;               // empty margin around the shape (px)
    const SAME_SCALE_ACROSS_SHAPES = false;  // false: each shape fills the frame
                                             // true: all shapes share one scale,
                                             //       so relative sizes are kept
    const BACKGROUNDS = { transparent: null, white: "#ffffff", black: "#000000" };
    // -----------------------------------------------------------------------

    const MEASURE_SIZE = 200;   // reference size used to measure each shape
    const MEASURE_CANVAS = 1200;
    const measurements = [];    // cached bounding boxes, one per shape

    // Fill the drop-downs from the real SHAPES and COLORS arrays.
    SHAPES.forEach((shape, index) => shapeSelect.add(new Option(shape.name, index)));
    COLORS.forEach((color, index) => colorSelect.add(new Option(color.name, index)));

    // Draw the shape once with drawManualShape() and find the pixels it covers
    // (fill + black border). Measuring real pixels means the border thickness
    // is included, so the border is never clipped at the edge of the PNG.
    function measureShape(shapeIndex) {
      if (measurements[shapeIndex]) return measurements[shapeIndex];
      const scratch = document.createElement("canvas");
      scratch.width = scratch.height = MEASURE_CANVAS;
      const g = scratch.getContext("2d", { willReadFrequently: true });
      const origin = MEASURE_CANVAS / 2;
      drawManualShape(SHAPES[shapeIndex].points, origin, origin, MEASURE_SIZE, 1, [0, 0, 0], g);
      const data = g.getImageData(0, 0, MEASURE_CANVAS, MEASURE_CANVAS).data;
      let minX = MEASURE_CANVAS, minY = MEASURE_CANVAS, maxX = -1, maxY = -1;
      for (let y = 0; y < MEASURE_CANVAS; y += 1) {
        for (let x = 0; x < MEASURE_CANVAS; x += 1) {
          if (data[(y * MEASURE_CANVAS + x) * 4 + 3] > 0) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      measurements[shapeIndex] = {
        width: maxX + 1 - minX,
        height: maxY + 1 - minY,
        // where the middle of the drawn shape sits relative to the draw origin
        centerX: (minX + maxX + 1) / 2 - origin,
        centerY: (minY + maxY + 1) / 2 - origin,
      };
      return measurements[shapeIndex];
    }

    // Work out the size and position that centre the shape in the PNG.
    // One uniform scale is used for x and y, so the shape is never stretched.
    function layoutFor(shapeIndex) {
      const available = EXPORT_SIZE - EXPORT_PADDING * 2;
      const fitScale = (index) => {
        const m = measureShape(index);
        return available / Math.max(m.width, m.height);
      };
      const scale = SAME_SCALE_ACROSS_SHAPES
        ? Math.min(...SHAPES.map((_, index) => fitScale(index)))
        : fitScale(shapeIndex);
      const m = measureShape(shapeIndex);
      return {
        size: MEASURE_SIZE * scale,
        x: EXPORT_SIZE / 2 - m.centerX * scale,
        y: EXPORT_SIZE / 2 - m.centerY * scale,
      };
    }

    // Build one 325 x 325 image canvas using the existing drawManualShape().
    function renderExport(shapeIndex, colorIndex, background) {
      const out = document.createElement("canvas");
      out.width = EXPORT_SIZE;
      out.height = EXPORT_SIZE;
      const g = out.getContext("2d");
      if (BACKGROUNDS[background]) {
        g.fillStyle = BACKGROUNDS[background];
        g.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
      }
      const layout = layoutFor(shapeIndex);
      drawManualShape(
        SHAPES[shapeIndex].points,
        layout.x, layout.y, layout.size, 1,
        COLORS[colorIndex].value,
        g
      );
      return out;
    }

    function fileNameFor(shapeIndex, colorIndex, background) {
      const shapeSlug = SHAPES[shapeIndex].name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      return `${shapeSlug}_${COLORS[colorIndex].name}_${background}.png`;
    }

    function currentSelection() {
      return {
        shapeIndex: Number(shapeSelect.value),
        colorIndex: Number(colorSelect.value),
        background: backgroundSelect.value,
      };
    }

    function updatePreview() {
      const { shapeIndex, colorIndex, background } = currentSelection();
      preview.width = EXPORT_SIZE;
      preview.height = EXPORT_SIZE;
      preview.dataset.bg = background; // lets CSS show a checkerboard when transparent
      const g = preview.getContext("2d");
      g.clearRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
      g.drawImage(renderExport(shapeIndex, colorIndex, background), 0, 0);
    }

    function toPngBlob(canvasElement) {
      return new Promise((resolve, reject) => {
        canvasElement.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("Could not create PNG"))),
          "image/png"
        );
      });
    }

    function saveBlob(blob, fileName) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function setBusy(busy) {
      [downloadButton, downloadAllButton, downloadZipButton].forEach((button) => {
        button.disabled = busy;
      });
    }

    async function downloadCurrent() {
      const { shapeIndex, colorIndex, background } = currentSelection();
      const blob = await toPngBlob(renderExport(shapeIndex, colorIndex, background));
      saveBlob(blob, fileNameFor(shapeIndex, colorIndex, background));
      statusText.textContent = `Downloaded ${fileNameFor(shapeIndex, colorIndex, background)}`;
    }

    // All 16 combinations, in the same order as the task's shape ids.
    function allCombinations() {
      const list = [];
      COLORS.forEach((_, colorIndex) => {
        SHAPES.forEach((_, shapeIndex) => list.push({ shapeIndex, colorIndex }));
      });
      return list;
    }

    // 16 separate PNG downloads. The short pause keeps browsers from dropping
    // some of them; Chrome may ask once to "allow multiple downloads".
    async function downloadAllSeparately() {
      const { background } = currentSelection();
      const list = allCombinations();
      for (let i = 0; i < list.length; i += 1) {
        const { shapeIndex, colorIndex } = list[i];
        const blob = await toPngBlob(renderExport(shapeIndex, colorIndex, background));
        saveBlob(blob, fileNameFor(shapeIndex, colorIndex, background));
        statusText.textContent = `Downloading ${i + 1} of ${list.length}...`;
        await sleep(300);
      }
      statusText.textContent = `Downloaded ${list.length} PNGs`;
    }

    // All 16 in a single .zip (no browser prompts, nothing dropped).
    async function downloadAllAsZip() {
      const { background } = currentSelection();
      const files = [];
      for (const { shapeIndex, colorIndex } of allCombinations()) {
        const blob = await toPngBlob(renderExport(shapeIndex, colorIndex, background));
        files.push({
          name: fileNameFor(shapeIndex, colorIndex, background),
          data: new Uint8Array(await blob.arrayBuffer()),
        });
      }
      saveBlob(buildZip(files), `shapes_${background}.zip`);
      statusText.textContent = `Downloaded shapes_${background}.zip (${files.length} PNGs)`;
    }

    // Minimal ZIP writer (stored, not compressed - PNGs are already compressed).
    const CRC_TABLE = (() => {
      const table = new Uint32Array(256);
      for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
      }
      return table;
    })();

    function crc32(bytes) {
      let c = 0xffffffff;
      for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    }

    function buildZip(files) {
      const encoder = new TextEncoder();
      const parts = [];
      const central = [];
      let offset = 0;
      files.forEach((file) => {
        const nameBytes = encoder.encode(file.name);
        const crc = crc32(file.data);
        const size = file.data.length;

        const local = new DataView(new ArrayBuffer(30));
        local.setUint32(0, 0x04034b50, true);
        local.setUint16(4, 20, true);
        local.setUint16(6, 0x0800, true);   // UTF-8 file names
        local.setUint16(8, 0, true);        // method 0 = stored
        local.setUint16(12, 0x21, true);    // date 1980-01-01
        local.setUint32(14, crc, true);
        local.setUint32(18, size, true);
        local.setUint32(22, size, true);
        local.setUint16(26, nameBytes.length, true);
        parts.push(new Uint8Array(local.buffer), nameBytes, file.data);

        const entry = new DataView(new ArrayBuffer(46));
        entry.setUint32(0, 0x02014b50, true);
        entry.setUint16(4, 20, true);
        entry.setUint16(6, 20, true);
        entry.setUint16(8, 0x0800, true);
        entry.setUint16(14, 0x21, true);
        entry.setUint32(16, crc, true);
        entry.setUint32(20, size, true);
        entry.setUint32(24, size, true);
        entry.setUint16(28, nameBytes.length, true);
        entry.setUint32(42, offset, true);
        central.push(new Uint8Array(entry.buffer), nameBytes);

        offset += 30 + nameBytes.length + size;
      });

      const centralSize = central.reduce((sum, chunk) => sum + chunk.length, 0);
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, files.length, true);
      end.setUint16(10, files.length, true);
      end.setUint32(12, centralSize, true);
      end.setUint32(16, offset, true);
      return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/zip" });
    }

    function run(task) {
      setBusy(true);
      task()
        .catch((error) => { statusText.textContent = `Export failed: ${error.message}`; })
        .finally(() => setBusy(false));
    }

    [shapeSelect, colorSelect, backgroundSelect].forEach((control) => {
      control.addEventListener("change", updatePreview);
    });
    downloadButton.addEventListener("click", () => run(downloadCurrent));
    downloadAllButton.addEventListener("click", () => run(downloadAllSeparately));
    downloadZipButton.addEventListener("click", () => run(downloadAllAsZip));

    updatePreview();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initShapesExport);
  } else {
    initShapesExport();
  }
})();
