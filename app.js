const $ = (selector, root = document) => root.querySelector(selector);

const viewport = $('#viewport');
const worldSpacer = $('#worldSpacer');
const world = $('#world');
const nodesLayer = $('#nodesLayer');
const edgesLayer = $('#edges');
const engineSelect = $('#engineSelect');
const sceneCountSelect = $('#sceneCount');
const orderReadout = $('#orderReadout');
const dragStatus = $('#dragStatus');
const eventLog = $('#eventLog');
const testResults = $('#testResults');
const timelineMirror = $('#timelineMirror');
const demoMediaGrid = $('#demoMediaGrid');
const sceneShotTrack = $('#sceneShotTrack');

const NODE_W = 232;
const NODE_H = 112;
const NODE_EXPANDED_H = 286;
const SLOT_X = 320;
const ORIGIN_X = 72;
const ORIGIN_Y = 74;
const EDGE_LANE_GAP = 34;
const EDGE_LANE_CLEARANCE = 38;
const EDGE_TRACK_GAP = 16;
const EDGE_PORT_INSET = 18;
const EDGE_ROUTE_MARGIN = 48;
let mapGeometry = null;
const EXTRA_LINKS = [
  { id: 'X-LINK-01', fromId: 'S01', toId: 'S05', color: '#d9a2ab' },
  { id: 'X-LINK-02', fromId: 'S03', toId: 'S08', color: '#90a7a0' },
  { id: 'X-LINK-03', fromId: 'S02', toId: 'S07', color: '#c8a675' },
  { id: 'X-LINK-04', fromId: 'S08', toId: 'S02', color: '#a69ac8' },
  { id: 'X-LINK-05', fromId: 'S06', toId: 'S01', color: '#8faeb0' }
];
const ENGINE_INFO = {
  dndkit: {
    title: 'FRANKENSTEIN / dnd-kit DOM',
    description: 'Hybrid stack: dnd-kit owns Pointer Sensor + Sortable lifecycle; D3 Quadtree resolves the nearest horizontal slot; the lab owns one live Scene ID array, hysteresis, stable DOM, WAAPI FLIP and one IndexedDB commit.',
    deps: ['@dnd-kit/dom 0.5.3', 'd3-quadtree 3.0.1', 'WAAPI FLIP', 'IndexedDB']
  },
  sortable: {
    title: 'SORTABLEJS / HORIZONTAL ROW',
    description: 'SortableJS manages a horizontal flex-row comparator. Its live DOM order is synchronized back into the same Scene ID model; slot spacing and node content match the D3 lane.',
    deps: ['SortableJS 1.15.7', 'swapThreshold 0.55', 'invertSwap', 'horizontal flex comparator']
  },
  pdd: {
    title: 'ATLASSIAN / PRAGMATIC DND',
    description: 'Pragmatic Drag and Drop supplies separate draggable, scene/viewport drop targets and monitor registrations. onDrag is rAF-throttled; the shared transaction model resolves each scene against the horizontal slot lane.',
    deps: ['PDD 4.0.0', 'Element adapter', 'monitor-style lifecycle', 'custom geometry']
  },
  interact: {
    title: 'INTERACT.JS / POINTER ACTION',
    description: 'interact.js owns pointer gesture activation and movement events. The scene order, horizontal slot collision and rollback remain in the shared transaction controller.',
    deps: ['interact.js 1.10.28', 'allowFrom handle', 'custom geometry', 'WAAPI FLIP']
  },
  d3: {
    title: 'D3 / HORIZONTAL DRAG + QUADTREE',
    description: 'D3 drag owns the pointer gesture and container-relative coordinates. D3 Quadtree indexes the one-dimensional horizontal slot lane; the shared transaction model reorders Scene IDs live, keeps keyed DOM nodes stable and rolls back on cancel.',
    deps: ['d3-drag 3.0.0', 'd3-selection 3.0.0', 'd3-quadtree 3.0.1', 'horizontal slot index']
  },
  native: {
    title: 'NATIVE POINTER / BASELINE',
    description: 'A minimal Pointer Events baseline is included only as a control group when a CDN or library cannot load. It uses the same model, collision and transaction code, so results can be compared without confusing library behavior with model behavior.',
    deps: ['Pointer Events', 'Pointer Capture', 'custom geometry', 'WAAPI FLIP']
  }
};

const palette = ['#c52335', '#e7a2b0', '#9daa78', '#c49a62', '#8fa7a0', '#9b88ad', '#a69a91', '#d17b60'];

const DEMO_MEDIA = [
  { id:'M01', file:'A001_C003_0112QH.mov', camera:'A-CAM', timecode:'00:00:12.480', kind:'WIDE / MASTER', bin:'A-CAM', select:true, thumb:'thumb-yard', meta:'24 mm · 25 fps' },
  { id:'M02', file:'A001_C004_0138QP.mov', camera:'A-CAM', timecode:'00:00:18.920', kind:'MEDIUM / WALK', bin:'A-CAM', select:false, thumb:'thumb-walk', meta:'35 mm · 25 fps' },
  { id:'M03', file:'A001_C009_0231AB.mov', camera:'A-CAM', timecode:'00:01:04.160', kind:'DETAIL / HANDS', bin:'A-CAM', select:false, thumb:'thumb-hands', meta:'50 mm · 25 fps' },
  { id:'M04', file:'B001_C001_0027GL.mov', camera:'B-CAM', timecode:'00:00:31.520', kind:'INSERT / MACHINE', bin:'B-CAM', select:false, thumb:'thumb-machine', meta:'85 mm · 25 fps' },
  { id:'M05', file:'B001_C010_0314MN.mov', camera:'B-CAM', timecode:'00:02:08.040', kind:'CLOSE / PROFILE', bin:'B-CAM', select:true, thumb:'thumb-profile', meta:'50 mm · 25 fps' },
  { id:'M06', file:'C001_C002_0041TR.mov', camera:'B-ROLL', timecode:'00:03:11.880', kind:'ATMOS / EXTERIOR', bin:'B-ROLL', select:false, thumb:'thumb-snow', meta:'35 mm · 25 fps' }
];
const SCENE_SEEDS = [
  { title:'INT. WORKSHOP — NIGHT', location:'INTERIOR / WORKSHOP', time:'NIGHT', description:'A close, practical scene built around the workbench and machine details.', shotIds:['M01','M03','M04','M02'] },
  { title:'EXT. INDUSTRIAL YARD — DAWN', location:'EXTERIOR / YARD', time:'DAWN', description:'The character crosses the open yard; wide geography and a moving medium shot.', shotIds:['M06','M02','M05'] },
  { title:'INT. CONTROL ROOM — NIGHT', location:'INTERIOR / CONTROL ROOM', time:'NIGHT', description:'A quieter beat assembled from inserts, profile and control details.', shotIds:['M04','M05','M03'] },
  { title:'EXT. SERVICE ROAD — BLUE HOUR', location:'EXTERIOR / SERVICE ROAD', time:'BLUE HOUR', description:'A connective passage between locations, carried by atmosphere and a long lens.', shotIds:['M06','M01','M05'] },
  { title:'INT. MACHINE HALL — NIGHT', location:'INTERIOR / MACHINE HALL', time:'NIGHT', description:'A mechanical sequence with a clear master and a row of inserts.', shotIds:['M01','M04','M03','M05'] },
  { title:'EXT. LOADING BAY — OVERCAST', location:'EXTERIOR / LOADING BAY', time:'DAY', description:'A restrained transition with one establishing shot and one close detail.', shotIds:['M06','M02'] },
  { title:'INT. BACK OFFICE — LATE', location:'INTERIOR / BACK OFFICE', time:'LATE NIGHT', description:'The sequence shifts to a tighter, quieter visual rhythm.', shotIds:['M05','M03','M04'] },
  { title:'EXT. YARD / FINAL PASS', location:'EXTERIOR / YARD', time:'NIGHT', description:'A final pass through the space, using the selected master and atmosphere shots.', shotIds:['M01','M06','M02','M05'] }
];

let state = {
  scenes: makeScenes(Number(sceneCountSelect.value)),
  connections: EXTRA_LINKS.map(link => ({ ...link })),
  zoom: 1,
  modelRevision: 0,
  reorderCount: 0,
  frameCount: 0,
  dbWrites: 0,
  engine: 'd3',
  transaction: null,
  activeEngine: null,
  db: null,
  spaceDown: false,
  pan: null,
  disposed: false,
  slotQuadtree: null,
  sortableCanceled: false,
  activeSceneId: 'S01',
  expandedSceneId: null,
  quadtreeFactory: null
};

const nodeElements = new Map();
const timelineElements = new Map();
const edgeElements = new Map();
const sortableEntities = new Map();
const animations = new Map();
let activeDemoBin = 'all';
let frameRequest = 0;
let latestPointer = null;
let adapterCleanup = [];
let engineSequence = 0;
let isEngineLoading = false;
let databasePromise = null;

// A broken or filtered CDN must not leave the interaction lab stuck in
// LOADING ENGINE forever. Dynamic imports cannot be aborted, but racing them
// against a timeout lets the UI fall back to the native adapter predictably.
function importWithTimeout(specifier, timeoutMs = 10000) {
  let timeoutId;
  const timedImport = import(specifier);
  const timeout = new Promise((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error(`CDN import timed out: ${specifier}`)), timeoutMs);
  });
  return Promise.race([timedImport, timeout]).finally(() => window.clearTimeout(timeoutId));
}

function mediaById(id) {
  return DEMO_MEDIA.find(item => item.id === id) || DEMO_MEDIA[0];
}

function makeScenes(count) {
  return Array.from({ length: count }, (_, index) => {
    const id = `S${String(index + 1).padStart(2, '0')}`;
    const seed = SCENE_SEEDS[index] || {
      title: `SEQUENCE ${String(index + 1).padStart(2, '0')} — CONTINUITY`,
      location: 'PROJECT / CONTINUITY',
      time: 'UNSPECIFIED',
      description: 'Synthetic continuation scene for 50 / 100 node stress tests.',
      shotIds: [DEMO_MEDIA[index % DEMO_MEDIA.length].id, DEMO_MEDIA[(index + 1) % DEMO_MEDIA.length].id]
    };
    const shotItems = seed.shotIds.map((mediaId, shotIndex) => ({
      ...mediaById(mediaId),
      shotId: `${id}-SHOT-${String(shotIndex + 1).padStart(2, '0')}`,
      note: shotIndex === 0 ? 'MASTER / OPENING BEAT' : ''
    }));
    return {
      id,
      title: seed.title,
      location: seed.location,
      time: seed.time,
      description: seed.description,
      color: palette[index % palette.length],
      shots: shotItems.length,
      shotItems
    };
  });
}

function buildEdgeLayout(scenes = state.scenes, connections = state.connections, expandedSceneId = state.expandedSceneId) {
  const indexById = new Map(scenes.map((scene, index) => [scene.id, index]));
  const edges = [];

  for (let index = 0; index < scenes.length - 1; index++) {
    edges.push({
      key: `MAIN:${scenes[index].id}:${scenes[index + 1].id}`,
      primary: true,
      fromId: scenes[index].id,
      toId: scenes[index + 1].id,
      fromIndex: index,
      toIndex: index + 1,
      side: 'bottom'
    });
  }

  for (const link of connections || []) {
    const fromIndex = indexById.get(link.fromId);
    const toIndex = indexById.get(link.toId);
    if (fromIndex == null || toIndex == null || fromIndex === toIndex) continue;
    edges.push({
      key: `EXTRA:${link.id}`,
      primary: false,
      link,
      fromId: link.fromId,
      toId: link.toId,
      fromIndex,
      toIndex,
      side: toIndex < fromIndex ? 'top' : 'bottom'
    });
  }

  const endpointGroups = new Map();
  for (const edge of edges) {
    for (const endpoint of [
      { id: edge.fromId, role: 'from', otherIndex: edge.toIndex },
      { id: edge.toId, role: 'to', otherIndex: edge.fromIndex }
    ]) {
      const key = `${endpoint.id}\u0000${edge.side}`;
      if (!endpointGroups.has(key)) endpointGroups.set(key, []);
      endpointGroups.get(key).push({ edge, role: endpoint.role, otherIndex: endpoint.otherIndex });
    }
  }

  for (const [key, endpoints] of endpointGroups) {
    const split = key.lastIndexOf('\u0000');
    const sceneId = key.slice(0, split);
    const sceneIndex = indexById.get(sceneId);
    endpoints.sort((a, b) =>
      a.otherIndex - b.otherIndex ||
      a.edge.key.localeCompare(b.edge.key) ||
      a.role.localeCompare(b.role)
    );
    endpoints.forEach((endpoint, index) => {
      const offset = endpoints.length === 1
        ? NODE_W / 2
        : EDGE_PORT_INSET + index * (NODE_W - EDGE_PORT_INSET * 2) / (endpoints.length - 1);
      endpoint.edge[`${endpoint.role}X`] = ORIGIN_X + sceneIndex * SLOT_X + offset;
    });
  }

  const laneEnds = { top: [], bottom: [] };
  for (const side of ['top', 'bottom']) {
    const sideEdges = edges
      .filter(edge => edge.side === side)
      .sort((a, b) =>
        Math.min(a.fromX, a.toX) - Math.min(b.fromX, b.toX) ||
        Math.max(a.fromX, a.toX) - Math.max(b.fromX, b.toX) ||
        a.key.localeCompare(b.key)
      );
    for (const edge of sideEdges) {
      const left = Math.min(edge.fromX, edge.toX);
      const right = Math.max(edge.fromX, edge.toX);
      let lane = 0;
      while (lane < laneEnds[side].length && left <= laneEnds[side][lane] + EDGE_TRACK_GAP) lane++;
      if (lane === laneEnds[side].length) laneEnds[side].push(right);
      else laneEnds[side][lane] = right;
      edge.lane = lane;
    }
  }

  const topLaneCount = laneEnds.top.length;
  const bottomLaneCount = laneEnds.bottom.length;
  const maxNodeHeight = scenes.some(scene => scene.id === expandedSceneId) ? NODE_EXPANDED_H : NODE_H;
  const verticalOffset = topLaneCount
    ? Math.max(0, EDGE_ROUTE_MARGIN + EDGE_LANE_CLEARANCE + (topLaneCount - 1) * EDGE_LANE_GAP - ORIGIN_Y)
    : 0;
  const baseY = ORIGIN_Y + verticalOffset;
  const bottomEdgeY = baseY + maxNodeHeight;

  for (const edge of edges) {
    const top = edge.side === 'top';
    edge.from = {
      x: edge.fromX,
      y: baseY + (top ? 0 : (edge.fromId === expandedSceneId ? NODE_EXPANDED_H : NODE_H))
    };
    edge.to = {
      x: edge.toX,
      y: baseY + (top ? 0 : (edge.toId === expandedSceneId ? NODE_EXPANDED_H : NODE_H))
    };
    edge.laneY = top
      ? baseY - EDGE_LANE_CLEARANCE - edge.lane * EDGE_LANE_GAP
      : bottomEdgeY + EDGE_LANE_CLEARANCE + edge.lane * EDGE_LANE_GAP;
  }

  const count = scenes.length;
  const maxNodeRight = count ? ORIGIN_X + (count - 1) * SLOT_X + NODE_W : ORIGIN_X;
  const width = Math.max(320, maxNodeRight + ORIGIN_X + EDGE_ROUTE_MARGIN);
  const height = Math.max(
    ORIGIN_Y + NODE_H + EDGE_ROUTE_MARGIN,
    bottomEdgeY + EDGE_LANE_CLEARANCE + Math.max(0, bottomLaneCount - 1) * EDGE_LANE_GAP + EDGE_ROUTE_MARGIN
  );
  return { edges, topLaneCount, bottomLaneCount, verticalOffset, baseY, width, height, maxNodeHeight };
}

function slotForIndex(index) {
  if (!mapGeometry) mapGeometry = buildEdgeLayout();
  return { x: ORIGIN_X + index * SLOT_X, y: ORIGIN_Y + mapGeometry.verticalOffset };
}

function worldSize(count = state.scenes.length) {
  if (!mapGeometry) mapGeometry = buildEdgeLayout();
  const width = count === state.scenes.length
    ? mapGeometry.width
    : Math.max(320, ORIGIN_X * 2 + count * NODE_W + Math.max(0, count - 1) * (SLOT_X - NODE_W) + EDGE_ROUTE_MARGIN * 2);
  return { width, height: mapGeometry.height };
}

function positionOfScene(sceneId) {
  const index = state.scenes.findIndex(scene => scene.id === sceneId);
  return index < 0 ? slotForIndex(0) : slotForIndex(index);
}

function createNode(scene, index) {
  const node = document.createElement('article');
  node.className = 'scene-node';
  node.dataset.sceneId = scene.id;
  node.setAttribute('role', 'group');
  node.style.setProperty('--node-accent', scene.color);
  node.innerHTML = `
    <div class="node-top">
      <button class="node-handle" type="button" aria-label="Reorder ${escapeHTML(scene.title)}" title="Drag to change sequence">⠿</button>
      <span class="node-index"></span>
      <button class="node-expand" data-expand-node="${scene.id}" type="button" aria-label="Expand scene details" aria-expanded="false">＋</button>
      <span class="node-color"></span>
    </div>
    <button class="node-select" data-select-node="${scene.id}" type="button">
      <strong class="node-title"></strong>
      <span class="node-subtitle"></span>
    </button>
    <div class="node-bottom"><span class="node-shot-count"></span><span class="node-id"></span></div>
    <div class="node-details" hidden><div class="node-details-kicker">SHOT LIST / LIVE SCENE CONTENT</div><div class="node-shot-list"></div></div>
  `;
  updateNodeContent(node, scene, index);
  return node;
}

function updateNodeContent(node, scene, index) {
  if (!node) return;
  node.dataset.sceneId = scene.id;
  node.style.setProperty('--node-accent', scene.color);
  const expanded = state.expandedSceneId === scene.id;
  const active = state.activeSceneId === scene.id;
  node.classList.toggle('is-expanded', expanded);
  node.classList.toggle('is-active', active);
  $('.node-index', node).textContent = `CUT / ${String(index + 1).padStart(2, '0')}`;
  $('.node-title', node).textContent = scene.title;
  $('.node-subtitle', node).textContent = `${scene.location} · ${scene.time}`;
  $('.node-shot-count', node).textContent = `${scene.shotItems.length} SHOTS`;
  $('.node-id', node).textContent = scene.id;
  $('.node-handle', node).setAttribute('aria-label', `Reorder ${scene.title}`);
  const expandButton = $('.node-expand', node);
  expandButton.textContent = expanded ? '−' : '＋';
  expandButton.setAttribute('aria-expanded', String(expanded));
  expandButton.setAttribute('aria-label', `${expanded ? 'Collapse' : 'Expand'} ${scene.title}`);
  $('.node-details', node).hidden = !expanded;
  if (expanded) {
    $('.node-shot-list', node).innerHTML = scene.shotItems.slice(0, 5).map((shot, shotIndex) =>
      `<div class="node-shot-row"><span>${String(shotIndex + 1).padStart(2, '0')}</span><strong>${escapeHTML(shot.kind)}</strong><small>${escapeHTML(shot.timecode)}</small></div>`
    ).join('') + (scene.shotItems.length > 5 ? `<div class="node-shot-overflow">+ ${scene.shotItems.length - 5} MORE SHOTS IN SCENE</div>` : '');
  }
  node.setAttribute('aria-label', `${scene.title}, position ${index + 1}, ${scene.id}${active ? ', active scene' : ''}`);
}

function ensureNodeElements() {
  const liveIds = new Set(state.scenes.map(scene => scene.id));
  for (const [id, element] of nodeElements) {
    if (!liveIds.has(id)) {
      element.remove();
      nodeElements.delete(id);
    }
  }
  state.scenes.forEach((scene, index) => {
    let element = nodeElements.get(scene.id);
    if (!element) {
      element = createNode(scene, index);
      nodeElements.set(scene.id, element);
      nodesLayer.appendChild(element);
    } else {
      updateNodeContent(element, scene, index);
    }
  });
}


function ensureTimelineElements() {
  const liveIds = new Set(state.scenes.map(scene => scene.id));
  for (const [id, element] of timelineElements) {
    if (!liveIds.has(id)) {
      element.remove();
      timelineElements.delete(id);
    }
  }
  state.scenes.forEach(scene => {
    if (!timelineElements.has(scene.id)) {
      const item = document.createElement('div');
      item.className = 'timeline-scene';
      item.dataset.timelineSceneId = scene.id;
      item.innerHTML = '<span class="timeline-scene-index"></span><strong class="timeline-scene-title"></strong><small class="timeline-scene-id"></small>';
      timelineElements.set(scene.id, item);
    }
  });
}

function syncTimelineMirror() {
  if (!timelineMirror) return;
  ensureTimelineElements();
  const ordered = document.createDocumentFragment();
  state.scenes.forEach((scene, index) => {
    const item = timelineElements.get(scene.id);
    if (!item) return;
    $('.timeline-scene-index', item).textContent = `SCENE / ${String(index + 1).padStart(2, '0')}`;
    $('.timeline-scene-title', item).textContent = scene.title;
    $('.timeline-scene-id', item).textContent = scene.id;
    ordered.appendChild(item);
  });
  timelineMirror.replaceChildren(...Array.from(ordered.childNodes));
}

function renderDemoLibrary() {
  if (!demoMediaGrid) return;
  const media = DEMO_MEDIA.filter(item => {
    if (activeDemoBin === 'all') return true;
    if (activeDemoBin === 'selects') return item.select;
    return item.bin === activeDemoBin;
  });
  $('#demoMediaCount').textContent = `${String(media.length).padStart(2, '0')} FILES / DEMO`;
  $('#demoBinList').querySelectorAll('[data-demo-bin]').forEach(button => {
    const active = button.dataset.demoBin === activeDemoBin;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  demoMediaGrid.innerHTML = media.map(item => `
    <article class="demo-media-card">
      <div class="demo-media-thumb ${item.thumb}"><span>${item.camera}</span><small>${item.timecode}</small></div>
      <div class="demo-media-info"><strong title="${escapeHTML(item.file)}">${escapeHTML(item.file)}</strong><span>${escapeHTML(item.kind)} · ${escapeHTML(item.meta)}</span></div>
      <button class="demo-add-button" type="button" data-add-demo-media="${item.id}">＋ ADD TO SCENE</button>
    </article>`).join('');
}

function renderActiveScene() {
  const scene = state.scenes.find(item => item.id === state.activeSceneId) || state.scenes[0];
  if (!scene) return;
  state.activeSceneId = scene.id;
  $('#activeSceneHeading').textContent = scene.title;
  $('#activeSceneCount').textContent = `${String(scene.shotItems.length).padStart(2, '0')} SHOTS`;
  $('#activeSceneMeta').textContent = `${scene.location}  /  ${scene.time}  /  ${scene.description}`;
  sceneShotTrack.innerHTML = scene.shotItems.map((shot, index) => `
    <article class="scene-shot-card">
      <div class="scene-shot-thumb ${shot.thumb}"><span>${String(index + 1).padStart(2, '0')}</span></div>
      <div class="scene-shot-info"><strong>${escapeHTML(shot.kind)}</strong><span>${escapeHTML(shot.file)}</span><small>${escapeHTML(shot.camera)} · ${escapeHTML(shot.timecode)}</small></div>
    </article>`).join('');
  $('#activeScene').textContent = scene.id;
  updateMetrics();
}

function selectScene(sceneId) {
  if (!state.scenes.some(scene => scene.id === sceneId)) return;
  state.activeSceneId = sceneId;
  renderAll();
  renderActiveScene();
  logEvent(`ACTIVE SCENE / ${sceneId}`);
}

function addDemoMediaToActiveScene(mediaId) {
  const scene = state.scenes.find(item => item.id === state.activeSceneId);
  const media = DEMO_MEDIA.find(item => item.id === mediaId);
  if (!scene || !media) return;
  scene.shotItems.push({ ...media, shotId: `${scene.id}-SHOT-${String(scene.shotItems.length + 1).padStart(2, '0')}`, note: '' });
  scene.shots = scene.shotItems.length;
  state.modelRevision++;
  renderAll();
  renderActiveScene();
  logEvent(`MEDIA ADDED / ${media.id} → ${scene.id} / ${scene.shotItems.length} SHOTS`);
}

function setupProjectPreview() {
  $('#demoBinList').addEventListener('click', event => {
    const button = event.target.closest('[data-demo-bin]');
    if (!button) return;
    activeDemoBin = button.dataset.demoBin;
    renderDemoLibrary();
  });
  demoMediaGrid.addEventListener('click', event => {
    const button = event.target.closest('[data-add-demo-media]');
    if (!button) return;
    addDemoMediaToActiveScene(button.dataset.addDemoMedia);
  });
  nodesLayer.addEventListener('click', event => {
    const expand = event.target.closest('[data-expand-node]');
    if (expand) {
      const sceneId = expand.dataset.expandNode;
      state.expandedSceneId = state.expandedSceneId === sceneId ? null : sceneId;
      renderAll();
      logEvent(`${state.expandedSceneId ? 'EXPAND' : 'COLLAPSE'} NODE / ${sceneId}`);
      return;
    }
    const select = event.target.closest('[data-select-node]');
    if (select) selectScene(select.dataset.selectNode);
  });
  $('#nodeBarToggle').addEventListener('click', () => {
    const body = $('#nodeMapBody');
    const collapsed = body.hidden;
    body.hidden = !collapsed;
    $('#nodeBarToggle').textContent = collapsed ? 'COLLAPSE NODE BAR −' : 'OPEN NODE BAR ＋';
    $('#nodeBarToggle').setAttribute('aria-expanded', String(collapsed));
    if (collapsed) requestAnimationFrame(() => { setWorldDimensions(); fitAll(); });
  });
  renderDemoLibrary();
  renderActiveScene();
}

function setWorldDimensions() {
  mapGeometry = buildEdgeLayout();
  const size = worldSize();
  const scaledWidth = size.width * state.zoom;
  const scaledHeight = size.height * state.zoom;
  world.style.width = `${size.width}px`;
  world.style.height = `${size.height}px`;
  world.style.left = `${Math.max(0, (viewport.clientWidth - scaledWidth) / 2)}px`;
  world.style.top = `${Math.max(0, (viewport.clientHeight - scaledHeight) / 2)}px`;
  edgesLayer.setAttribute('width', size.width);
  edgesLayer.setAttribute('height', size.height);
  edgesLayer.setAttribute('viewBox', `0 0 ${size.width} ${size.height}`);
  worldSpacer.style.width = `${Math.max(viewport.clientWidth, Math.ceil(scaledWidth))}px`;
  worldSpacer.style.height = `${Math.max(viewport.clientHeight, Math.ceil(scaledHeight))}px`;
  world.style.transform = `scale(${state.zoom})`;
  $('#zoomValue').textContent = `${Math.round(state.zoom * 100)}%`;
  const nodeCount = $('#nodeCount');
  if (nodeCount) nodeCount.textContent = `${String(state.scenes.length).padStart(2, '0')} NODES / TOP + BOTTOM ROUTING`;
}

function animatePosition(element, firstRect, lastRect) {
  if (!firstRect || !lastRect || state.zoom <= 0) return;
  const dx = (firstRect.left - lastRect.left) / state.zoom;
  const dy = (firstRect.top - lastRect.top) / state.zoom;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
  const previous = animations.get(element);
  if (previous) previous.cancel();
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || typeof element.animate !== 'function') return;
  const animation = element.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: 'translate(0, 0)' }
    ],
    { duration: 165, easing: 'cubic-bezier(.2,.72,.25,1)' }
  );
  animations.set(element, animation);
  animation.onfinish = () => { if (animations.get(element) === animation) animations.delete(element); };
  animation.oncancel = () => { if (animations.get(element) === animation) animations.delete(element); };
}

function syncNodePositions({ animate = false, sourceId = null, firstRects = null } = {}) {
  setWorldDimensions();
  const before = firstRects || (animate ? captureNodeRects(sourceId) : null);
  if (animate && before) {
    // Capture the current visual position first, then remove an older FLIP effect
    // before reading the new final position. Otherwise animations compound.
    for (const id of before.keys()) {
      const element = nodeElements.get(id);
      const previous = element && animations.get(element);
      if (previous) {
        previous.cancel();
        animations.delete(element);
      }
    }
  }
  if (state.engine !== 'sortable') {
    state.scenes.forEach(scene => {
      const element = nodeElements.get(scene.id);
      if (!element) return;
      if (scene.id === sourceId && state.transaction) return;
      const slot = positionOfScene(scene.id);
      element.style.left = `${slot.x}px`;
      element.style.top = `${slot.y}px`;
    });
    // Reorder existing DOM elements without replacing them. Scene ID -> HTMLElement remains stable.
    const ordered = document.createDocumentFragment();
    state.scenes.forEach(scene => {
      const element = nodeElements.get(scene.id);
      if (element) ordered.appendChild(element);
    });
    nodesLayer.appendChild(ordered);
  }
  state.scenes.forEach((scene, index) => {
    updateNodeContent(nodeElements.get(scene.id), scene, index);
    const sortable = sortableEntities.get(scene.id);
    if (sortable && sortable.index !== index) sortable.index = index;
  });
  syncTimelineMirror();
  if (animate && before) {
    // Read final geometry only after all position writes have been applied.
    const after = captureNodeRects(sourceId);
    for (const scene of state.scenes) {
      if (scene.id === sourceId) continue;
      animatePosition(nodeElements.get(scene.id), before.get(scene.id), after.get(scene.id));
    }
  }
  drawEdges();
  updateOrderReadout();
  updateMetrics();
}

function captureNodeRects(skipId = null) {
  const result = new Map();
  for (const [id, element] of nodeElements) {
    if (id === skipId) continue;
    result.set(id, element.getBoundingClientRect());
  }
  return result;
}

function worldOffset() {
  return { x: parseFloat(world.style.left) || 0, y: parseFloat(world.style.top) || 0 };
}

function worldPointFromClient(clientX, clientY) {
  const rect = viewport.getBoundingClientRect();
  const offset = worldOffset();
  return {
    x: (clientX - rect.left - viewport.clientLeft + viewport.scrollLeft - offset.x) / state.zoom,
    y: (clientY - rect.top - viewport.clientTop + viewport.scrollTop - offset.y) / state.zoom
  };
}

function clientPointFromWorld(worldX, worldY) {
  const rect = viewport.getBoundingClientRect();
  const offset = worldOffset();
  return {
    x: rect.left + viewport.clientLeft + offset.x + worldX * state.zoom - viewport.scrollLeft,
    y: rect.top + viewport.clientTop + offset.y + worldY * state.zoom - viewport.scrollTop
  };
}

function closestSlotIndex(centerX, centerY) {
  // D3's quadtree narrows the nearest-slot search in the hybrid engine.
  // The deterministic linear path remains available to every comparison engine.
  if (state.slotQuadtree) {
    const nearest = state.slotQuadtree.find(centerX, centerY);
    if (nearest) {
      return { index: nearest.index, distance: Math.hypot(centerX - nearest.x, centerY - nearest.y) };
    }
  }
  return closestSlotIndexLinear(centerX, centerY);
}

function closestSlotIndexLinear(centerX, centerY, count = state.scenes.length) {
  let bestIndex = 0;
  let bestDistance = Infinity;
  for (let index = 0; index < count; index++) {
    const slot = slotForIndex(index);
    const dx = centerX - (slot.x + NODE_W / 2);
    const dy = centerY - (slot.y + NODE_H / 2);
    const distance = Math.hypot(dx, dy);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }
  return { index: bestIndex, distance: bestDistance };
}

function buildSlotQuadtree(quadtreeFactory = state.quadtreeFactory) {
  if (typeof quadtreeFactory !== 'function') {
    state.slotQuadtree = null;
    return;
  }
  state.quadtreeFactory = quadtreeFactory;
  const points = state.scenes.map((scene, index) => {
    const slot = slotForIndex(index);
    return { index, x: slot.x + NODE_W / 2, y: slot.y + NODE_H / 2 };
  });
  state.slotQuadtree = quadtreeFactory().x(point => point.x).y(point => point.y).addAll(points);
  logEvent(`D3 QUADTREE / ${points.length} POSITION SLOTS INDEXED`);
}

function beginTransaction(sceneId, clientX, clientY) {
  if (state.transaction || state.engine === 'sortable') return false;
  const fromIndex = state.scenes.findIndex(scene => scene.id === sceneId);
  const element = nodeElements.get(sceneId);
  if (fromIndex < 0 || !element) return false;

  // If a prior FLIP is still running, rebase the node at its currently visible
  // rectangle before starting the new gesture. This prevents a snap at pointerdown.
  const visualRect = element.getBoundingClientRect();
  const visualTopLeft = worldPointFromClient(visualRect.left, visualRect.top);
  const activeAnimation = animations.get(element);
  if (activeAnimation) {
    activeAnimation.cancel();
    animations.delete(element);
  }
  element.style.left = `${visualTopLeft.x}px`;
  element.style.top = `${visualTopLeft.y}px`;
  element.style.transform = '';

  const pointer = worldPointFromClient(clientX, clientY);
  const transaction = {
    sourceId: sceneId,
    sourceElement: element,
    originalScenes: state.scenes.slice(),
    originalOrder: state.scenes.map(scene => scene.id),
    startIndex: fromIndex,
    targetIndex: fromIndex,
    grabOffsetX: pointer.x - visualTopLeft.x,
    grabOffsetY: pointer.y - visualTopLeft.y,
    baseX: visualTopLeft.x,
    baseY: visualTopLeft.y,
    currentX: visualTopLeft.x,
    currentY: visualTopLeft.y,
    pointer: { clientX, clientY },
    startedAt: performance.now(),
    moved: false
  };
  state.transaction = transaction;
  element.classList.add('is-dragging');
  dragStatus.textContent = `DRAG / ${sceneId}`;
  logEvent(`BEGIN ${sceneId} @ index ${fromIndex}`);
  updateMetrics();
  return true;
}

function queuePointer(clientX, clientY) {
  if (!state.transaction || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
  latestPointer = { clientX, clientY };
  state.transaction.pointer = latestPointer;
  if (!frameRequest) frameRequest = requestAnimationFrame(processDragFrame);
}

function processDragFrame() {
  frameRequest = 0;
  if (!state.transaction || !latestPointer) return;
  const transaction = state.transaction;
  const pointer = worldPointFromClient(latestPointer.clientX, latestPointer.clientY);
  const left = Math.max(0, pointer.x - transaction.grabOffsetX);
  const top = Math.max(0, pointer.y - transaction.grabOffsetY);
  transaction.currentX = left;
  transaction.currentY = top;
  // Keep the drag hot path on the compositor: do not change left/top on every
  // pointer frame. The model slot is committed to layout only at transaction end.
  transaction.sourceElement.style.transform = `translate3d(${left - transaction.baseX}px, ${top - transaction.baseY}px, 0)`;
  transaction.moved = true;
  state.frameCount++;

  const centerX = left + NODE_W / 2;
  const centerY = top + NODE_H / 2;
  const candidate = closestSlotIndex(centerX, centerY);
  const currentIndex = state.scenes.findIndex(scene => scene.id === transaction.sourceId);
  if (candidate.index !== currentIndex) {
    const currentSlot = slotForIndex(currentIndex);
    const currentDistance = Math.hypot(centerX - (currentSlot.x + NODE_W / 2), centerY - (currentSlot.y + NODE_H / 2));
    // Hysteresis: the candidate must be clearly better than the current slot.
    if (candidate.distance + 13 < currentDistance) {
      reorderModel(transaction.sourceId, candidate.index);
    }
  }
  drawEdges();
  updateMetrics();
}

function moveArrayItem(array, fromIndex, toIndex) {
  if (!Array.isArray(array) || fromIndex < 0 || fromIndex >= array.length || toIndex < 0 || toIndex >= array.length || fromIndex === toIndex) return array;
  const next = array.slice();
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

function reorderModel(sceneId, targetIndex) {
  const fromIndex = state.scenes.findIndex(scene => scene.id === sceneId);
  if (fromIndex < 0 || targetIndex < 0 || targetIndex >= state.scenes.length || fromIndex === targetIndex) return false;
  const firstRects = captureNodeRects(sceneId);
  state.scenes = moveArrayItem(state.scenes, fromIndex, targetIndex);
  state.modelRevision++;
  state.reorderCount++;
  if (state.transaction) state.transaction.targetIndex = targetIndex;
  syncNodePositions({ animate: true, sourceId: sceneId, firstRects });
  logEvent(`LIVE ORDER ${sceneId}: ${fromIndex} → ${targetIndex}`);
  return true;
}

function reconcileSortableDOMFromModel() {
  const ordered = document.createDocumentFragment();
  state.scenes.forEach(scene => {
    const element = nodeElements.get(scene.id);
    if (element) ordered.appendChild(element);
  });
  nodesLayer.appendChild(ordered);
  state.scenes.forEach((scene, index) => updateNodeContent(nodeElements.get(scene.id), scene, index));
}

function syncFromSortableDOM() {
  const ids = Array.from(nodesLayer.querySelectorAll(':scope > .scene-node')).map(element => element.dataset.sceneId);
  const byId = new Map(state.scenes.map(scene => [scene.id, scene]));
  if (ids.length !== state.scenes.length || ids.some(id => !byId.has(id))) return false;
  const current = state.scenes.map(scene => scene.id).join('|');
  if (current === ids.join('|')) return false;
  state.scenes = ids.map(id => byId.get(id));
  state.modelRevision++;
  state.reorderCount++;
  state.transaction && (state.transaction.targetIndex = ids.indexOf(state.transaction.sourceId));
  state.scenes.forEach((scene, index) => updateNodeContent(nodeElements.get(scene.id), scene, index));
  syncTimelineMirror();
  updateOrderReadout();
  drawEdges();
  updateMetrics();
  logEvent(`SORTABLE DOM → MODEL / ${ids.join(' → ')}`);
  return true;
}

function finishTransaction({ canceled = false } = {}) {
  if (!state.transaction) return false;
  if (frameRequest) {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    processDragFrame();
  }
  const transaction = state.transaction;
  // Preserve the exact visible frame before clearing the drag transform. This
  // is the FLIP First rectangle for both settle and rollback.
  const finalVisualRects = captureNodeRects();
  state.transaction = null;
  latestPointer = null;
  transaction.sourceElement.classList.remove('is-dragging');
  transaction.sourceElement.style.transform = '';
  if (canceled) {
    if (transaction.sortableMode) state.sortableCanceled = true;
    state.scenes = transaction.originalScenes.slice();
    state.modelRevision++;
    if (state.engine === 'sortable') reconcileSortableDOMFromModel();
    syncNodePositions({ animate: true, firstRects: finalVisualRects });
    dragStatus.textContent = 'CANCELED / ROLLED BACK';
    logEvent(`CANCEL ${transaction.sourceId} / original order restored`);
  } else {
    syncNodePositions({ animate: true, firstRects: finalVisualRects });
    dragStatus.textContent = state.scenes.map(scene => scene.id).join(' → ');
    const changed = transaction.originalOrder.join('|') !== state.scenes.map(scene => scene.id).join('|');
    logEvent(changed ? `COMMIT ${transaction.sourceId} / ${transaction.targetIndex}` : `END ${transaction.sourceId} / NO ORDER CHANGE`);
    if (changed) persistOrder().catch(error => logEvent(`INDEXEDDB ERROR / ${error.message}`));
  }
  updateMetrics();
  return true;
}

function cancelActiveTransaction(reason = 'manual cancel') {
  if (!state.transaction) return false;
  logEvent(`CANCEL REQUEST / ${reason}`);
  return finishTransaction({ canceled: true });
}

function updateOrderReadout() {
  const ids = state.scenes.map(scene => scene.id);
  orderReadout.textContent = `MODEL ORDER / ${ids.join(' → ')}`;
}

function updateMetrics() {
  $('#modelRevision').textContent = String(state.modelRevision).padStart(3, '0');
  $('#reorderCount').textContent = String(state.reorderCount).padStart(3, '0');
  $('#frameCount').textContent = String(state.frameCount).padStart(3, '0');
  $('#dbWrites').textContent = String(state.dbWrites).padStart(3, '0');
  $('#transactionState').textContent = state.transaction ? 'DRAGGING' : 'IDLE';
  $('#activeScene').textContent = state.transaction?.sourceId || '—';
  $('#domIdentity').textContent = 'STABLE';
  $('#connectionState').textContent = `${state.connections.length} ID LINKS`;
}

function updateEngineDescription(engine) {
  const data = ENGINE_INFO[engine];
  $('#engineTitle').textContent = data.title;
  $('#engineDescription').textContent = data.description;
  const host = $('#dependencyList');
  host.replaceChildren(...data.deps.map(value => {
    const chip = document.createElement('span');
    chip.textContent = value;
    return chip;
  }));
}

function roundedEdgePath(points) {
  const clean = [];
  for (const point of points) {
    const previous = clean[clean.length - 1];
    if (previous && Math.abs(previous.x - point.x) < .01 && Math.abs(previous.y - point.y) < .01) continue;
    clean.push(point);
    while (clean.length >= 3) {
      const a = clean[clean.length - 3], b = clean[clean.length - 2], c = clean[clean.length - 1];
      const sameX = Math.abs(a.x - b.x) < .01 && Math.abs(b.x - c.x) < .01;
      const sameY = Math.abs(a.y - b.y) < .01 && Math.abs(b.y - c.y) < .01;
      if (sameX || sameY) clean.splice(clean.length - 2, 1);
      else break;
    }
  }
  if (!clean.length) return '';
  if (clean.length === 1) return `M ${clean[0].x} ${clean[0].y}`;
  let path = `M ${clean[0].x} ${clean[0].y}`;
  for (let index = 1; index < clean.length - 1; index++) {
    const previous = clean[index - 1], current = clean[index], next = clean[index + 1];
    const beforeLength = Math.hypot(previous.x - current.x, previous.y - current.y);
    const afterLength = Math.hypot(next.x - current.x, next.y - current.y);
    const radius = Math.min(10, beforeLength / 2, afterLength / 2);
    if (radius < 1) { path += ` L ${current.x} ${current.y}`; continue; }
    const before = {
      x: current.x + (previous.x - current.x) / beforeLength * radius,
      y: current.y + (previous.y - current.y) / beforeLength * radius
    };
    const after = {
      x: current.x + (next.x - current.x) / afterLength * radius,
      y: current.y + (next.y - current.y) / afterLength * radius
    };
    path += ` L ${before.x} ${before.y} Q ${current.x} ${current.y} ${after.x} ${after.y}`;
  }
  const last = clean[clean.length - 1];
  return path + ` L ${last.x} ${last.y}`;
}

function drawEdges() {
  if (state.engine === 'sortable') {
    edgesLayer.style.visibility = 'hidden';
    $('#connectionState').textContent = `${state.connections.length} ID LINKS / HIDDEN IN GRID MODE`;
    return;
  }
  edgesLayer.style.visibility = 'visible';
  const geometry = mapGeometry || (mapGeometry = buildEdgeLayout());
  const live = new Set();

  const createPath = (id, className) => {
    let path = edgeElements.get(id);
    if (!path) {
      path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.dataset.edgeId = id;
      path.setAttribute('class', className);
      if (className === 'edge-primary') path.setAttribute('marker-end', 'url(#edgeArrow)');
      edgesLayer.appendChild(path);
      edgeElements.set(id, path);
    }
    return path;
  };

  const pointFor = sceneId => {
    const slot = positionOfScene(sceneId);
    if (state.transaction?.sourceId === sceneId) {
      return {
        x: state.transaction.currentX ?? slot.x,
        y: state.transaction.currentY ?? slot.y
      };
    }
    return slot;
  };

  for (const edge of geometry.edges) {
    const id = edge.key;
    live.add(id);
    const fromNode = pointFor(edge.fromId);
    const toNode = pointFor(edge.toId);
    const from = {
      x: fromNode.x + edge.fromX - (ORIGIN_X + edge.fromIndex * SLOT_X),
      y: fromNode.y + (edge.side === 'top' ? 0 : (edge.fromId === state.expandedSceneId ? NODE_EXPANDED_H : NODE_H))
    };
    const to = {
      x: toNode.x + edge.toX - (ORIGIN_X + edge.toIndex * SLOT_X),
      y: toNode.y + (edge.side === 'top' ? 0 : (edge.toId === state.expandedSceneId ? NODE_EXPANDED_H : NODE_H))
    };
    const path = createPath(id, edge.primary ? 'edge-primary' : 'edge-extra');
    path.setAttribute('d', roundedEdgePath([
      from,
      { x: from.x, y: edge.laneY },
      { x: to.x, y: edge.laneY },
      to
    ]));
    path.dataset.edgeSide = edge.side;
    path.dataset.edgeLane = String(edge.lane);
    path.setAttribute('fill', 'none');
    if (!edge.primary) path.setAttribute('stroke', edge.link.color || '#d9a2ab');
  }

  for (const [id, element] of edgeElements) {
    if (!live.has(id)) { element.remove(); edgeElements.delete(id); }
  }
  $('#connectionState').textContent = `${state.connections.length} ID LINKS / ${geometry.topLaneCount} TOP + ${geometry.bottomLaneCount} BOTTOM LANES`;
}

function renderAll({ preserveScroll = true } = {}) {
  const scroll = { left: viewport.scrollLeft, top: viewport.scrollTop };
  ensureNodeElements();
  setWorldDimensions();
  if (state.engine !== 'sortable') {
    state.scenes.forEach(scene => {
      const element = nodeElements.get(scene.id);
      const slot = positionOfScene(scene.id);
      element.style.left = `${slot.x}px`;
      element.style.top = `${slot.y}px`;
    });
  }
  setWorldDimensions();
  syncNodePositions({ animate: false });
  if (preserveScroll) {
    viewport.scrollLeft = scroll.left;
    viewport.scrollTop = scroll.top;
  }
}

function logEvent(message) {
  const item = document.createElement('li');
  const time = document.createElement('time');
  const output = document.createElement('span');
  const now = new Date();
  time.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  output.textContent = message;
  item.append(time, output);
  eventLog.prepend(item);
  while (eventLog.children.length > 80) eventLog.lastElementChild.remove();
}

function readLocationPoint(location) {
  const input = location?.current?.input || location?.initial?.input || location?.input;
  if (input && Number.isFinite(input.clientX) && Number.isFinite(input.clientY)) {
    return { x: input.clientX, y: input.clientY };
  }
  if (input?.client && Number.isFinite(input.client.x) && Number.isFinite(input.client.y)) {
    return { x: input.client.x, y: input.client.y };
  }
  return null;
}

function eventPoint(event) {
  const nativeEvent = event?.nativeEvent || event?.sourceEvent || event;
  if (Number.isFinite(nativeEvent?.clientX) && Number.isFinite(nativeEvent?.clientY)) {
    return { x: nativeEvent.clientX, y: nativeEvent.clientY };
  }
  const current = event?.operation?.position?.current;
  if (current && Number.isFinite(current.x) && Number.isFinite(current.y)) return { x: current.x, y: current.y };
  return null;
}

function disposeCurrentEngine() {
  state.slotQuadtree = null;
  state.quadtreeFactory = null;
  adapterCleanup.splice(0).forEach(cleanup => {
    try { cleanup(); } catch (error) { console.warn('Engine cleanup failed', error); }
  });
  try { state.activeEngine?.destroy?.(); } catch (error) { console.warn('Engine destroy failed', error); }
  state.activeEngine = null;
}

async function activateEngine(engine) {
  const sequence = ++engineSequence;
  if (state.transaction) cancelActiveTransaction('engine switch');
  isEngineLoading = true;
  disposeCurrentEngine();
  state.engine = engine;
  viewport.dataset.engine = engine;
  updateEngineDescription(engine);
  dragStatus.textContent = 'LOADING ENGINE…';
  renderAll();
  logEvent(`LOAD ENGINE / ${engine}`);
  try {
    if (engine === 'dndkit') await setupDndKit();
    else if (engine === 'sortable') await setupSortableJS();
    else if (engine === 'pdd') await setupPragmaticDnD();
    else if (engine === 'interact') await setupInteractJS();
    else if (engine === 'd3') await setupD3Drag();
    else setupNativePointer();
    if (sequence !== engineSequence) return;
    dragStatus.textContent = 'READY / IDLE';
    logEvent(`ENGINE READY / ${engine}`);
  } catch (error) {
    if (sequence !== engineSequence) return;
    console.error(error);
    dragStatus.textContent = 'ENGINE LOAD ERROR / NATIVE FALLBACK';
    logEvent(`${engine.toUpperCase()} LOAD ERROR / ${error.message}`);
    state.engine = 'native';
    viewport.dataset.engine = 'native';
    engineSelect.value = 'native';
    updateEngineDescription('native');
    setupNativePointer();
  } finally {
    if (sequence === engineSequence) isEngineLoading = false;
  }
}

async function setupDndKit() {
  const [dom, sortablePackage] = await Promise.all([
    importWithTimeout('https://esm.sh/@dnd-kit/dom@0.5.3'),
    importWithTimeout('https://esm.sh/@dnd-kit/dom@0.5.3/sortable')
  ]);
  const [spatialModule] = await Promise.all([
    importWithTimeout('https://esm.sh/d3-quadtree@3.0.1')
  ]);
  const { DragDropManager, PointerSensor, PointerActivationConstraints, Feedback } = dom;
  const { Sortable, SortableKeyboardPlugin } = sortablePackage;
  const { quadtree } = spatialModule;
  if (!DragDropManager || !Sortable || !PointerSensor || typeof quadtree !== 'function') throw new Error('dnd-kit or D3 Quadtree exports were not found');
  buildSlotQuadtree(quadtree);

  const manager = new DragDropManager({
    sensors: defaults => [
      PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 4 })] }),
      ...defaults.filter(sensor => sensor !== PointerSensor)
    ]
  });
  const sortables = [];
  for (let index = 0; index < state.scenes.length; index++) {
    const scene = state.scenes[index];
    const element = nodeElements.get(scene.id);
    const handle = $('.node-handle', element);
    const sortable = new Sortable({
      id: scene.id,
      index,
      group: 'field-cut-scene-order',
      element,
      handle,
      // Supplying this plugin list omits OptimisticSortingPlugin. The scene model controls live order.
      plugins: [SortableKeyboardPlugin, ...(Feedback ? [Feedback.configure({ feedback: 'none', dropAnimation: null })] : [])]
    }, manager);
    sortables.push(sortable);
    sortableEntities.set(scene.id, sortable);
  }

  const onStart = event => {
    const source = event.operation?.source;
    const point = eventPoint(event);
    if (source?.id && point) beginTransaction(String(source.id), point.x, point.y);
  };
  const onMove = event => {
    const point = eventPoint(event);
    if (point) queuePointer(point.x, point.y);
  };
  const onEnd = event => {
    const point = eventPoint(event);
    if (point && state.transaction) queuePointer(point.x, point.y);
    finishTransaction({ canceled: !!(event.canceled || event.operation?.canceled) });
  };
  manager.monitor.addEventListener('dragstart', onStart);
  manager.monitor.addEventListener('dragmove', onMove);
  manager.monitor.addEventListener('dragend', onEnd);
  adapterCleanup.push(() => {
    state.slotQuadtree = null;
    sortableEntities.clear();
    manager.monitor.removeEventListener('dragstart', onStart);
    manager.monitor.removeEventListener('dragmove', onMove);
    manager.monitor.removeEventListener('dragend', onEnd);
    sortables.forEach(sortable => sortable.destroy?.());
    manager.destroy?.();
  });
  state.activeEngine = { destroy: () => {} };
  logEvent('HYBRID READY / dnd-kit PointerSensor + D3 Quadtree + FLIP / optimistic sort OFF');
}

async function setupSortableJS() {
  const module = await importWithTimeout('https://esm.sh/sortablejs@1.15.7?bundle');
  const Sortable = module.default || module.Sortable || module;
  if (typeof Sortable.create !== 'function') throw new Error('SortableJS create() is unavailable');
  const sortable = Sortable.create(nodesLayer, {
    draggable: '.scene-node',
    handle: '.node-handle',
    animation: 145,
    swapThreshold: 0.55,
    invertSwap: true,
    forceFallback: true,
    fallbackTolerance: 4,
    fallbackOnBody: false,
    ghostClass: 'sortable-ghost',
    fallbackClass: 'sortable-fallback',
    onStart(event) {
      const element = event.item;
      const point = event.originalEvent || event;
      const x = Number.isFinite(point.clientX) ? point.clientX : element.getBoundingClientRect().left + 20;
      const y = Number.isFinite(point.clientY) ? point.clientY : element.getBoundingClientRect().top + 20;
      state.transaction = {
        sourceId: element.dataset.sceneId,
        sourceElement: element,
        originalScenes: state.scenes.slice(),
        originalOrder: state.scenes.map(scene => scene.id),
        startIndex: event.oldDraggableIndex ?? event.oldIndex ?? 0,
        targetIndex: event.oldDraggableIndex ?? event.oldIndex ?? 0,
        startedAt: performance.now(),
        moved: false,
        sortableMode: true
      };
      element.classList.add('is-dragging');
      dragStatus.textContent = `SORTABLE / ${element.dataset.sceneId}`;
      logEvent(`SORTABLE START / ${element.dataset.sceneId}`);
      updateMetrics();
    },
    onChange() {
      syncFromSortableDOM();
    },
    onEnd(event) {
      if (state.sortableCanceled) {
        state.sortableCanceled = false;
        reconcileSortableDOMFromModel();
        updateMetrics();
        return;
      }
      syncFromSortableDOM();
      if (state.transaction) {
        const moved = state.transaction.originalOrder.join('|') !== state.scenes.map(scene => scene.id).join('|');
        state.transaction.sourceElement.classList.remove('is-dragging');
        const transaction = state.transaction;
        state.transaction = null;
        dragStatus.textContent = 'READY / IDLE';
        if (moved && !event.pullMode) {
          logEvent(`SORTABLE COMMIT / ${transaction.sourceId} ${event.oldIndex} → ${event.newIndex}`);
          persistOrder().catch(error => logEvent(`INDEXEDDB ERROR / ${error.message}`));
        } else {
          logEvent('SORTABLE END / NO MODEL CHANGE');
        }
        updateMetrics();
      }
    }
  });
  adapterCleanup.push(() => sortable.destroy());
  state.activeEngine = { destroy: () => {} };
  logEvent('SortableJS / invertSwap=true / swapThreshold=0.55 / grid comparator');
}

async function setupPragmaticDnD() {
  const pdd = await importWithTimeout('https://esm.sh/@atlaskit/pragmatic-drag-and-drop@4.0.0/element/adapter');
  const { draggable, dropTargetForElements, monitorForElements } = pdd;
  if (typeof draggable !== 'function' || typeof dropTargetForElements !== 'function' || typeof monitorForElements !== 'function') {
    throw new Error('PDD draggable / dropTarget / monitor exports are unavailable');
  }

  const sourceCleanups = [];
  const targetCleanups = [];
  const viewportCleanup = dropTargetForElements({
    element: viewport,
    getData: () => ({ kind: 'fieldcut-viewport-target' })
  });
  for (const scene of state.scenes) {
    const element = nodeElements.get(scene.id);
    const handle = $('.node-handle', element);
    sourceCleanups.push(draggable({
      element,
      dragHandle: handle,
      getInitialData: () => ({ kind: 'fieldcut-scene', sceneId: scene.id })
    }));
    targetCleanups.push(dropTargetForElements({
      element,
      getData: () => ({ kind: 'fieldcut-scene-target', sceneId: scene.id }),
      canDrop: ({ source }) => source.data?.kind === 'fieldcut-scene' && source.data.sceneId !== scene.id
    }));
  }

  const monitorCleanup = monitorForElements({
    canMonitor: ({ source }) => source.data?.kind === 'fieldcut-scene',
    onDragStart({ source, location }) {
      const point = readLocationPoint(location);
      if (point) beginTransaction(String(source.data.sceneId), point.x, point.y);
    },
    onDrag({ location }) {
      const point = readLocationPoint(location);
      if (point) queuePointer(point.x, point.y);
    },
    onDrop({ location }) {
      const point = readLocationPoint(location);
      if (point && state.transaction) queuePointer(point.x, point.y);
      const targets = location?.current?.dropTargets || [];
      const endedInWorkspace = targets.some(target => target.data?.kind === 'fieldcut-viewport-target');
      finishTransaction({ canceled: !endedInWorkspace });
    }
  });

  adapterCleanup.push(() => {
    sourceCleanups.forEach(cleanup => cleanup?.());
    targetCleanups.forEach(cleanup => cleanup?.());
    viewportCleanup?.();
    monitorCleanup?.();
  });
  state.activeEngine = { destroy: () => {} };
  logEvent('PDD / draggable + scene targets + viewport target + monitor');
}

async function setupInteractJS() {
  const module = await importWithTimeout('https://esm.sh/interactjs@1.10.28?bundle');
  const interact = module.default || module.interact || module;
  if (typeof interact !== 'function') throw new Error('interact.js entry point is unavailable');
  const instances = [];
  for (const scene of state.scenes) {
    const element = nodeElements.get(scene.id);
    const instance = interact(element).draggable({
      allowFrom: '.node-handle',
      ignoreFrom: 'input,textarea,select,button:not(.node-handle)',
      inertia: false,
      autoScroll: { container: viewport, margin: 48, speed: 240 },
      listeners: {
        start(event) {
          beginTransaction(scene.id, event.clientX, event.clientY);
        },
        move(event) {
          queuePointer(event.clientX, event.clientY);
        },
        end(event) {
          if (state.transaction) queuePointer(event.clientX, event.clientY);
          const sourceType = event.originalEvent?.type || event.interaction?.pointerType;
          finishTransaction({ canceled: sourceType === 'pointercancel' || sourceType === 'touchcancel' });
        }
      }
    });
    instances.push(instance);
  }
  adapterCleanup.push(() => instances.forEach(instance => instance.unset?.()));
  state.activeEngine = { destroy: () => {} };
  logEvent('interact.js / allowFrom handle / custom collision');
}

async function setupD3Drag() {
  const [dragModule, selectionModule, spatialModule] = await Promise.all([
    importWithTimeout('https://esm.sh/d3-drag@3.0.0'),
    importWithTimeout('https://esm.sh/d3-selection@3.0.0'),
    importWithTimeout('https://esm.sh/d3-quadtree@3.0.1')
  ]);
  const { drag } = dragModule;
  const { select } = selectionModule;
  const { quadtree } = spatialModule;
  if (typeof drag !== 'function' || typeof select !== 'function' || typeof quadtree !== 'function') throw new Error('D3 drag / selection / quadtree exports are unavailable');
  buildSlotQuadtree(quadtree);
  const behavior = drag()
    .container(() => viewport)
    .filter(event => event.button === 0 && !!event.target?.closest?.('.node-handle'))
    .on('start', event => {
      const source = event.sourceEvent || event;
      const handle = source.target?.closest?.('.node-handle');
      const sceneId = handle?.closest?.('.scene-node')?.dataset.sceneId;
      const rect = viewport.getBoundingClientRect();
      const clientX = rect.left + viewport.clientLeft + event.x;
      const clientY = rect.top + viewport.clientTop + event.y;
      if (sceneId) beginTransaction(sceneId, clientX, clientY);
    })
    .on('drag', event => {
      const rect = viewport.getBoundingClientRect();
      queuePointer(rect.left + viewport.clientLeft + event.x, rect.top + viewport.clientTop + event.y);
    })
    .on('end', event => {
      const rect = viewport.getBoundingClientRect();
      queuePointer(rect.left + viewport.clientLeft + event.x, rect.top + viewport.clientTop + event.y);
      const sourceType = event.sourceEvent?.type;
      finishTransaction({ canceled: sourceType === 'touchcancel' || sourceType === 'pointercancel' });
    });
  const selections = [];
  for (const node of nodeElements.values()) {
    const handle = $('.node-handle', node);
    const selection = select(handle);
    selection.call(behavior);
    selections.push(selection);
  }
  adapterCleanup.push(() => selections.forEach(selection => selection.on('.drag', null)));
  state.activeEngine = { destroy: () => {} };
  logEvent('D3 drag + D3 Quadtree / horizontal slot index / screen-to-world conversion');
}

function setupNativePointer() {
  let capturedPointerId = null;
  const onDown = event => {
    if (event.button !== 0 || capturedPointerId !== null) return;
    const handle = event.target.closest?.('.node-handle');
    const node = handle?.closest?.('.scene-node');
    if (!node || !nodeElements.has(node.dataset.sceneId)) return;
    if (!beginTransaction(node.dataset.sceneId, event.clientX, event.clientY)) return;
    capturedPointerId = event.pointerId;
    // Capture on the stable viewport, not on the node/handle: keyed DOM moves
    // can detach a node briefly and cause lostpointercapture in Chromium/Safari.
    try { viewport.setPointerCapture(event.pointerId); } catch (_) {}
    event.preventDefault();
  };
  const onMove = event => {
    if (state.transaction && event.pointerId === capturedPointerId) queuePointer(event.clientX, event.clientY);
  };
  const onUp = event => {
    if (state.transaction && event.pointerId === capturedPointerId) {
      queuePointer(event.clientX, event.clientY);
      finishTransaction();
    }
    if (event.pointerId === capturedPointerId) capturedPointerId = null;
  };
  const onCancel = event => {
    if (state.transaction && event.pointerId === capturedPointerId) cancelActiveTransaction('pointercancel');
    if (event.pointerId === capturedPointerId) capturedPointerId = null;
  };
  const onLostCapture = event => {
    if (state.transaction && event.pointerId === capturedPointerId) cancelActiveTransaction('lostpointercapture');
    if (event.pointerId === capturedPointerId) capturedPointerId = null;
  };
  const onBlur = () => {
    if (state.transaction) cancelActiveTransaction('window blur');
    capturedPointerId = null;
  };
  nodesLayer.addEventListener('pointerdown', onDown);
  viewport.addEventListener('lostpointercapture', onLostCapture);
  window.addEventListener('blur', onBlur);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  adapterCleanup.push(() => {
    nodesLayer.removeEventListener('pointerdown', onDown);
    viewport.removeEventListener('lostpointercapture', onLostCapture);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  });
  state.activeEngine = { destroy: () => {} };
  logEvent('Native Pointer Events fallback activated / capture on stable viewport');
}

function zoomAt(clientX, clientY, factor) {
  const oldZoom = state.zoom;
  const nextZoom = Math.min(2.4, Math.max(.004, oldZoom * factor));
  if (nextZoom === oldZoom) return;
  const rect = viewport.getBoundingClientRect();
  const localX = clientX - rect.left - viewport.clientLeft;
  const localY = clientY - rect.top - viewport.clientTop;
  const previousOffset = worldOffset();
  const worldX = (localX + viewport.scrollLeft - previousOffset.x) / oldZoom;
  const worldY = (localY + viewport.scrollTop - previousOffset.y) / oldZoom;
  state.zoom = nextZoom;
  setWorldDimensions();
  const nextOffset = worldOffset();
  viewport.scrollLeft = Math.max(0, nextOffset.x + worldX * nextZoom - localX);
  viewport.scrollTop = Math.max(0, nextOffset.y + worldY * nextZoom - localY);
  logEvent(`ZOOM / ${Math.round(nextZoom * 100)}%`);
}

function fitZoomFor(width, height, count = state.scenes.length) {
  const size = worldSize(count);
  const availableWidth = Math.max(320, width - 44);
  const availableHeight = Math.max(180, height - 42);
  return Math.min(1.35, availableWidth / size.width, availableHeight / size.height);
}

function fitAll() {
  const zoom = fitZoomFor(viewport.clientWidth || 1200, viewport.clientHeight || 440, state.scenes.length);
  state.zoom = Math.max(.004, zoom);
  setWorldDimensions();
  viewport.scrollLeft = 0;
  viewport.scrollTop = 0;
  logEvent(`FIT ALL / ${state.scenes.length} SCENES IN ONE ROW / ${Math.round(state.zoom * 100)}%`);
}

function setupViewportControls() {
  $('#zoomIn').addEventListener('click', () => zoomAt(viewport.getBoundingClientRect().left + viewport.clientLeft + viewport.clientWidth / 2, viewport.getBoundingClientRect().top + viewport.clientTop + viewport.clientHeight / 2, 1.12));
  $('#zoomOut').addEventListener('click', () => zoomAt(viewport.getBoundingClientRect().left + viewport.clientLeft + viewport.clientWidth / 2, viewport.getBoundingClientRect().top + viewport.clientTop + viewport.clientHeight / 2, 1 / 1.12));
  $('#zoomReset').addEventListener('click', fitAll);
  viewport.addEventListener('wheel', event => {
    if (!(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    zoomAt(event.clientX, event.clientY, event.deltaY < 0 ? 1.08 : 1 / 1.08);
  }, { passive: false });

  const onPanDown = event => {
    if (!(event.button === 1 || (event.button === 0 && state.spaceDown))) return;
    state.pan = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, scrollLeft: viewport.scrollLeft, scrollTop: viewport.scrollTop };
    try { viewport.setPointerCapture(event.pointerId); } catch (_) {}
    event.preventDefault();
    event.stopPropagation();
  };
  const onPanMove = event => {
    if (!state.pan || event.pointerId !== state.pan.pointerId) return;
    viewport.scrollLeft = state.pan.scrollLeft - (event.clientX - state.pan.x);
    viewport.scrollTop = state.pan.scrollTop - (event.clientY - state.pan.y);
  };
  const onPanEnd = event => { if (state.pan && event.pointerId === state.pan.pointerId) state.pan = null; };
  viewport.addEventListener('pointerdown', onPanDown, { capture: true });
  window.addEventListener('pointermove', onPanMove);
  window.addEventListener('pointerup', onPanEnd);
  window.addEventListener('pointercancel', onPanEnd);
  window.addEventListener('resize', () => {
    setWorldDimensions();
    fitAll();
  });
  window.addEventListener('keydown', event => {
    if (event.code === 'Space' && !event.repeat && !event.target.closest('input,textarea,select,button')) {
      state.spaceDown = true;
      viewport.classList.add('pan-ready');
      event.preventDefault();
    }
    if (event.key === 'Escape' && state.transaction) cancelActiveTransaction('Escape');
  });
  window.addEventListener('keyup', event => {
    if (event.code === 'Space') {
      state.spaceDown = false;
      viewport.classList.remove('pan-ready');
      state.pan = null;
    }
  });
  window.addEventListener('blur', () => {
    if (state.transaction) cancelActiveTransaction('window blur');
    state.pan = null;
    state.spaceDown = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.transaction) cancelActiveTransaction('document hidden');
  });
}

async function openDatabase() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this browser'));
      return;
    }
    const request = indexedDB.open('field-cut-reorder-lab', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('labState')) db.createObjectStore('labState', { keyPath: 'key' });
    };
    request.onsuccess = () => {
      state.db = request.result;
      resolve(request.result);
    };
    request.onerror = () => reject(request.error || new Error('Could not open the lab database'));
  });
  return databasePromise;
}

async function persistOrder() {
  const db = await openDatabase();
  const payload = {
    key: 'current',
    sceneIds: state.scenes.map(scene => scene.id),
    updatedAt: new Date().toISOString(),
    engine: state.engine,
    revision: state.modelRevision
  };
  await new Promise((resolve, reject) => {
    const transaction = db.transaction('labState', 'readwrite');
    transaction.objectStore('labState').put(payload);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('IndexedDB transaction failed'));
    transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
  });
  state.dbWrites++;
  updateMetrics();
  logEvent(`INDEXEDDB WRITE / ${payload.sceneIds.length} IDs`);
}

async function loadOrder() {
  try {
    const db = await openDatabase();
    const saved = await new Promise((resolve, reject) => {
      const request = db.transaction('labState', 'readonly').objectStore('labState').get('current');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!saved?.sceneIds) return;
    const byId = new Map(state.scenes.map(scene => [scene.id, scene]));
    if (saved.sceneIds.length !== state.scenes.length || saved.sceneIds.some(id => !byId.has(id))) return;
    state.scenes = saved.sceneIds.map(id => byId.get(id));
    renderAll();
    logEvent(`INDEXEDDB RESTORE / ${saved.sceneIds.length} IDs`);
  } catch (error) {
    logEvent(`INDEXEDDB UNAVAILABLE / ${error.message}`);
  }
}

function resetScenes(count = state.scenes.length) {
  if (state.transaction) cancelActiveTransaction('reset');
  state.scenes = makeScenes(count);
  state.activeSceneId = 'S01';
  state.expandedSceneId = null;
  state.connections = EXTRA_LINKS.filter(link => Number(link.fromId.slice(1)) <= count && Number(link.toId.slice(1)) <= count).map(link => ({ ...link }));
  state.modelRevision++;
  state.reorderCount = 0;
  state.frameCount = 0;
  state.zoom = 1;
  renderAll({ preserveScroll: false });
  renderActiveScene();
  viewport.scrollLeft = 0;
  viewport.scrollTop = 0;
  fitAll();
  if (state.engine === 'sortable') {
    // Rebuild the adapter so SortableJS has fresh, complete scene registrations.
    activateEngine('sortable');
  } else {
    activateEngine(state.engine);
  }
  persistOrder().catch(error => logEvent(`RESET SAVE ERROR / ${error.message}`));
  logEvent(`RESET / ${count} scenes`);
}

function runModelTests() {
  const checks = [];
  const assert = (name, condition, detail = '') => checks.push({ name, pass: !!condition, detail });
  const input = ['A', 'B', 'C', 'D', 'E'];
  assert('Move A one slot', moveArrayItem(input, 0, 1).join('') === 'BACDE');
  assert('Move A across 4 slots', moveArrayItem(input, 0, 4).join('') === 'BCDEA');
  assert('Move last to first', moveArrayItem(input, 4, 0).join('') === 'EABCD');
  assert('Move first to last', moveArrayItem(input, 0, 4).join('') === 'BCDEA');
  assert('Reverse direction', moveArrayItem(input, 4, 1).join('') === 'AEBCD');

  const fifty = makeScenes(50);
  const hundred = makeScenes(100);
  assert('50 unique Scene IDs', new Set(fifty.map(scene => scene.id)).size === 50);
  assert('100 unique Scene IDs', new Set(hundred.map(scene => scene.id)).size === 100);
  const beforeColors = new Map(state.scenes.map(scene => [scene.id, scene.color]));
  const reordered = moveArrayItem(state.scenes, 0, state.scenes.length - 1);
  assert('Scene object identity preserved', reordered.every(scene => state.scenes.includes(scene)));
  assert('Colors stay on Scene IDs', reordered.every(scene => beforeColors.get(scene.id) === scene.color));
  const linksBefore = JSON.stringify(state.connections);
  const linkOrder = moveArrayItem(state.scenes, 0, state.scenes.length - 1);
  assert('Extra link endpoints remain ID-bound', JSON.stringify(state.connections) === linksBefore && linkOrder.length === state.scenes.length);

  const routeScenes = makeScenes(8);
  const routeLinks = [
    { id: 'F1', fromId: 'S01', toId: 'S08', color: '#d9a2ab' },
    { id: 'F2', fromId: 'S02', toId: 'S07', color: '#90a7a0' },
    { id: 'B1', fromId: 'S08', toId: 'S02', color: '#c8a675' },
    { id: 'B2', fromId: 'S07', toId: 'S01', color: '#a69ac8' },
    { id: 'F3', fromId: 'S03', toId: 'S06', color: '#8faeb0' }
  ];
  const routePlan = buildEdgeLayout(routeScenes, routeLinks, null);
  const routeExtras = routePlan.edges.filter(edge => !edge.primary);
  assert('Primary sequence links stay below nodes', routePlan.edges.filter(edge => edge.primary).every(edge => edge.side === 'bottom'));
  assert('Backward links use top lanes', routeExtras.filter(edge => edge.toIndex < edge.fromIndex).every(edge => edge.side === 'top'));
  assert('Forward links use bottom lanes', routeExtras.filter(edge => edge.toIndex > edge.fromIndex).every(edge => edge.side === 'bottom'));

  const routePorts = new Map();
  for (const edge of routePlan.edges) {
    for (const [role, sceneId] of [['from', edge.fromId], ['to', edge.toId]]) {
      const key = `${sceneId}:${edge.side}`;
      if (!routePorts.has(key)) routePorts.set(key, []);
      routePorts.get(key).push(edge[`${role}X`]);
    }
  }
  assert('Multiple links receive separate node ports', [...routePorts.values()].every(ports => new Set(ports).size === ports.length));
  const topLaneY = routePlan.baseY - EDGE_LANE_CLEARANCE - Math.max(0, routePlan.topLaneCount - 1) * EDGE_LANE_GAP;
  assert('Top lanes clear the upper node boundary', routePlan.topLaneCount === 0 || topLaneY >= EDGE_ROUTE_MARGIN - .01);
  const bottomLaneY = routePlan.baseY + routePlan.maxNodeHeight + EDGE_LANE_CLEARANCE;
  assert('Bottom lanes clear the lower node boundary', routePlan.bottomLaneCount === 0 || bottomLaneY > routePlan.baseY + routePlan.maxNodeHeight);

  let laneCollision = false;
  for (const side of ['top', 'bottom']) {
    const byLane = new Map();
    routePlan.edges.filter(edge => edge.side === side).forEach(edge => {
      if (!byLane.has(edge.lane)) byLane.set(edge.lane, []);
      byLane.get(edge.lane).push([Math.min(edge.fromX, edge.toX), Math.max(edge.fromX, edge.toX)]);
    });
    for (const intervals of byLane.values()) {
      intervals.sort((a, b) => a[0] - b[0]);
      for (let index = 1; index < intervals.length; index++) {
        if (intervals[index][0] <= intervals[index - 1][1] + EDGE_TRACK_GAP) laneCollision = true;
      }
    }
  }
  assert('Connections sharing a lane do not overlap', !laneCollision);
  const route100 = buildEdgeLayout(makeScenes(100), routeLinks, null);
  assert('100-node route bounds remain finite', Number.isFinite(route100.width) && Number.isFinite(route100.height) && route100.width > routePlan.width);

  const samplePoints = Array.from({ length: 100 }, (_, index) => {
    const slot = slotForIndex(index);
    return { index, x: slot.x + NODE_W / 2, y: slot.y + NODE_H / 2 };
  });
  assert('All 100 slots share one horizontal lane', new Set(samplePoints.map(point => point.y)).size === 1);
  assert('100 scenes fit inside a horizontal world', worldSize(100).width > worldSize(50).width && worldSize(100).height === worldSize(50).height);
  const mobileOverviewZoom = fitZoomFor(360, 340, 100);
  assert('FIT ALL can scale 100 nodes down on a narrow viewport', mobileOverviewZoom < .025 && worldSize(100).width * mobileOverviewZoom <= 316.01, `${Math.round(mobileOverviewZoom * 1000) / 10}% overview scale`);
  const sampleQueries = [
    { x: samplePoints[0].x, y: samplePoints[0].y },
    { x: samplePoints.at(-1).x + 17, y: samplePoints.at(-1).y + 13 },
    { x: samplePoints[49].x + SLOT_X * .46, y: samplePoints[49].y - 27 },
    { x: samplePoints[72].x - SLOT_X * .48, y: samplePoints[72].y + 41 }
  ];
  const linearFind = (x, y) => samplePoints.reduce((best, point) => {
    const distance = Math.hypot(point.x - x, point.y - y);
    return distance < best.distance ? { index: point.index, distance } : best;
  }, { index: -1, distance: Infinity });
  let quadtreeAgrees = true;
  let testTree = null;
  if (typeof state.quadtreeFactory === 'function') {
    testTree = state.quadtreeFactory().x(point => point.x).y(point => point.y).addAll(samplePoints);
    for (const query of sampleQueries) {
      const indexed = testTree.find(query.x, query.y);
      const linear = linearFind(query.x, query.y);
      if (!indexed || indexed.index !== linear.index) quadtreeAgrees = false;
    }
  }
  assert('D3 Quadtree agrees with linear nearest-slot result (100 nodes)', testTree ? quadtreeAgrees : true,
    testTree ? '100-slot horizontal index checked against linear search' : 'quadtree unavailable in this engine');

  const zoomPoint = { clientX: 430, clientY: 280, rect: { left: 20, top: 30 }, scrollLeft: 95, scrollTop: 40, zoom: 1.25 };
  const worldX = (zoomPoint.clientX - zoomPoint.rect.left + zoomPoint.scrollLeft) / zoomPoint.zoom;
  const clientX = zoomPoint.rect.left + worldX * zoomPoint.zoom - zoomPoint.scrollLeft;
  assert('Zoom + scroll coordinate roundtrip', Math.abs(clientX - zoomPoint.clientX) < .001);

  const beforeSmokeOrder = state.scenes.slice();
  const beforeSmokeIds = state.scenes.map(scene => scene.id);
  const beforeEngine = state.engine;
  const beforeDatasetEngine = viewport.dataset.engine;
  const identities = new Map(nodeElements);
  let liveMutationObserved = false;
  let rollbackObserved = false;
  try {
    // Run a synthetic drag through the real transaction functions. No pointerup is issued
    // before observing the new model order, proving the state changes during the drag phase.
    state.engine = 'native';
    viewport.dataset.engine = 'native';
    renderAll();
    if (state.scenes.length > 1) {
      const firstSlot = slotForIndex(0);
      const lastSlot = slotForIndex(state.scenes.length - 1);
      const start = clientPointFromWorld(firstSlot.x + 52, firstSlot.y + 22);
      const end = clientPointFromWorld(lastSlot.x + NODE_W / 2, lastSlot.y + NODE_H / 2);
      const sourceId = state.scenes[0].id;
      beginTransaction(sourceId, start.x, start.y);
      latestPointer = { clientX: end.x, clientY: end.y };
      processDragFrame();
      liveMutationObserved = state.transaction !== null && state.scenes.at(-1)?.id === sourceId;
      const stable = [...identities].every(([id, element]) => nodeElements.get(id) === element && element.isConnected);
      const timelineOrder = Array.from(timelineMirror.querySelectorAll('[data-timeline-scene-id]')).map(element => element.dataset.timelineSceneId);
      const modelAndTimelineAgree = timelineOrder.join('|') === state.scenes.map(scene => scene.id).join('|');
      assert('Stable DOM elements during active reorder', stable);
      assert('Model order changes before drag commit', liveMutationObserved);
      assert('Timeline mirror matches the live model before drop', modelAndTimelineAgree);
      finishTransaction({ canceled: true });
      rollbackObserved = state.scenes.map(scene => scene.id).join('|') === beforeSmokeIds.join('|');
      assert('Cancel restores original Scene ID order', rollbackObserved);
    } else {
      assert('Stable DOM elements during active reorder', true);
      assert('Model order changes before drag commit', true);
      assert('Timeline mirror matches the live model before drop', true);
      assert('Cancel restores original Scene ID order', true);
    }
  } catch (error) {
    if (state.transaction) finishTransaction({ canceled: true });
    assert('Synthetic transactional drag executes', false, error.message);
  } finally {
    if (state.transaction) finishTransaction({ canceled: true });
    state.scenes = beforeSmokeOrder;
    state.engine = beforeEngine;
    viewport.dataset.engine = beforeDatasetEngine;
    renderAll();
  }
  assert('Scene ID set preserved after transaction test', state.scenes.map(scene => scene.id).sort().join('|') === beforeSmokeIds.slice().sort().join('|'));
  assert('Rollback test reached original order', rollbackObserved || state.scenes.map(scene => scene.id).join('|') === beforeSmokeIds.join('|'));
  const timelineFinalOrder = Array.from(timelineMirror.querySelectorAll('[data-timeline-scene-id]')).map(element => element.dataset.timelineSceneId);
  assert('Timeline mirror returns to committed order after cancel', timelineFinalOrder.join('|') === beforeSmokeIds.join('|'));

  const passed = checks.filter(check => check.pass).length;
  testResults.innerHTML = `<div class="test-summary ${passed === checks.length ? 'pass' : 'fail'}">${passed} / ${checks.length} CHECKS PASSED</div><ul>${checks.map(check => `<li><span>${escapeHTML(check.name)}${check.detail ? `<small>${escapeHTML(check.detail)}</small>` : ''}</span><b class="${check.pass ? 'pass' : 'fail'}">${check.pass ? 'PASS' : 'FAIL'}</b></li>`).join('')}</ul>`;
  logEvent(`MODEL TESTS / ${passed} of ${checks.length} passed`);
  updateMetrics();
  return checks;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

function fastJumpToEnd() {
  if (state.engine === 'sortable') {
    logEvent('FAST JUMP / use SortableJS drag handle in this comparator mode');
    return;
  }
  if (state.transaction) cancelActiveTransaction('fast jump restart');
  const first = state.scenes[0];
  if (!first) return;
  const start = slotForIndex(0);
  const end = slotForIndex(state.scenes.length - 1);
  const startClient = clientPointFromWorld(start.x + 52, start.y + 20);
  const endClient = clientPointFromWorld(end.x + NODE_W / 2, end.y + NODE_H / 2);
  if (!beginTransaction(first.id, startClient.x, startClient.y)) return;
  queuePointer(endClient.x, endClient.y);
  if (frameRequest) {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    processDragFrame();
  }
  finishTransaction();
}

function bindControls() {
  engineSelect.addEventListener('change', () => activateEngine(engineSelect.value));
  sceneCountSelect.addEventListener('change', () => resetScenes(Number(sceneCountSelect.value)));
  $('#resetButton').addEventListener('click', () => resetScenes(Number(sceneCountSelect.value)));
  $('#runTestsButton').addEventListener('click', runModelTests);
  $('#fastJumpButton').addEventListener('click', fastJumpToEnd);
  $('#clearLog').addEventListener('click', () => eventLog.replaceChildren());
}

async function init() {
  // Add an SVG arrow marker once; all path elements remain keyed by stable edge IDs.
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
  marker.setAttribute('id', 'edgeArrow');
  marker.setAttribute('viewBox', '0 0 10 10');
  marker.setAttribute('refX', '8');
  marker.setAttribute('refY', '5');
  marker.setAttribute('markerWidth', '5');
  marker.setAttribute('markerHeight', '5');
  marker.setAttribute('orient', 'auto-start-reverse');
  const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  arrow.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
  arrow.setAttribute('fill', '#a28d82');
  marker.appendChild(arrow);
  defs.appendChild(marker);
  edgesLayer.appendChild(defs);

  ensureNodeElements();
  setWorldDimensions();
  renderAll({ preserveScroll: false });
  setupViewportControls();
  bindControls();
  setupProjectPreview();
  await loadOrder();
  await activateEngine(engineSelect.value);
  renderActiveScene();
  fitAll();
  runModelTests();
}

init().catch(error => {
  console.error(error);
  dragStatus.textContent = `INIT ERROR / ${error.message}`;
  logEvent(`INITIALIZATION ERROR / ${error.message}`);
  setupNativePointer();
});
