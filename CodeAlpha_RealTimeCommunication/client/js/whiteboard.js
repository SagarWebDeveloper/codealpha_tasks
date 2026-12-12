/**
 * Shared whiteboard.
 * - Draws line segments on a fixed-size canvas (CSS scales it responsively).
 * - Emits each segment as a `whiteboard-draw` event over Socket.io.
 * - Receives peers' segments and redraws them.
 * - The server keeps the stroke history and sends `whiteboard-sync` to late
 *   joiners so everyone sees the same board.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('whiteboard');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const colorInput = $('board-color');
  const sizeInput = $('board-size');
  const penBtn = $('tool-pen');
  const eraserBtn = $('tool-eraser');
  const clearBtn = $('board-clear');

  const strokes = []; // local mirror of the board for redraws
  let tool = 'pen';
  let drawing = false;
  let last = null;
  let boundSocket = null;

  function setTool(next) {
    tool = next;
    penBtn.classList.toggle('active', tool === 'pen');
    eraserBtn.classList.toggle('active', tool === 'eraser');
  }

  function getPos(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  function drawStroke(stroke, record) {
    if (!stroke) return;

    const s = {
      x0: Number(stroke.x0),
      y0: Number(stroke.y0),
      x1: Number(stroke.x1),
      y1: Number(stroke.y1),
      color: stroke.color || '#000000',
      size: Number(stroke.size) || 2,
      tool: stroke.tool === 'eraser' ? 'eraser' : 'pen'
    };
    if (![s.x0, s.y0, s.x1, s.y1].every(Number.isFinite)) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = s.size;

    if (s.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = s.color;
    }

    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.lineTo(s.x1, s.y1);
    ctx.stroke();
    ctx.restore();

    if (record) strokes.push(s);
  }

  function redrawAll() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of strokes) drawStroke(stroke, false);
  }

  function clearBoard(emit) {
    strokes.length = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (emit) {
      const socket = window.AppSocket;
      if (socket) socket.emit('whiteboard-clear');
    }
  }

  function pointerDown(event) {
    drawing = true;
    last = getPos(event);
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (_) {
      /* ignore */
    }
  }

  function pointerMove(event) {
    if (!drawing || !last) return;
    const pos = getPos(event);

    const stroke = {
      x0: last.x,
      y0: last.y,
      x1: pos.x,
      y1: pos.y,
      color: tool === 'eraser' ? '#000000' : colorInput.value,
      size: parseInt(sizeInput.value, 10) || 2,
      tool
    };

    drawStroke(stroke, true);
    const socket = window.AppSocket;
    if (socket) socket.emit('whiteboard-draw', stroke);
    last = pos;
  }

  function pointerUp() {
    drawing = false;
    last = null;
  }

  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointerleave', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);

  penBtn.addEventListener('click', () => setTool('pen'));
  eraserBtn.addEventListener('click', () => setTool('eraser'));
  clearBtn.addEventListener('click', () => clearBoard(true));

  /**
   * Bind socket listeners once the room socket exists.
   * Called by webrtc.js after it creates the Socket.io connection.
   * @returns {boolean} true when bound (or already bound)
   */
  function bindSocket() {
    const socket = window.AppSocket;
    if (!socket) return false;
    if (boundSocket === socket) return true;
    boundSocket = socket;

    socket.on('whiteboard-draw', (stroke) => {
      drawStroke(stroke, true);
    });

    socket.on('whiteboard-clear', () => {
      clearBoard(false);
    });

    socket.on('whiteboard-sync', ({ strokes: serverStrokes } = {}) => {
      strokes.length = 0;
      if (Array.isArray(serverStrokes)) {
        for (const stroke of serverStrokes) strokes.push(stroke);
      }
      redrawAll();
    });

    return true;
  }

  window.Whiteboard = { bindSocket, redrawAll };
})();
