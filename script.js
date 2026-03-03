import gsap from 'https://cdn.skypack.dev/gsap@3.13.0';
import Draggable from 'https://cdn.skypack.dev/gsap@3.13.0/Draggable';
import { Pane } from 'https://cdn.skypack.dev/tweakpane@4.0.4';
gsap.registerPlugin(Draggable);

const config = {
  theme: 'system',
  details: true,
  usetriangle: true,
  showtriangle: false
};

const hotspots = [];
const hotspotControls = new Map(); // Keep track of hotspot controls

const ctrl = new Pane({
  title: 'config',
  expanded: true
});

// Create hotspots folder
const hotspotsFolder = ctrl.addFolder({
  title: 'hotspots',
  expanded: true
});

let showTriangle;
const update = () => {
  document.documentElement.dataset.theme = config.theme;
  document.documentElement.dataset.details = config.details;
  document.documentElement.dataset.usetriangle = config.usetriangle;
  document.documentElement.dataset.showtriangle = config.showtriangle;
  ctrl.refresh();
};

const sync = event => {
  if (
    !document.startViewTransition ||
    event.target.controller.view.labelElement.innerText !== 'theme'
  )
    return update();
  document.startViewTransition(() => update());
};

// Function to update hotspot position
const updateHotspotPosition = hotspot => {
  const element = document.querySelector(`[data-id="${hotspot.id}"]`);
  if (element) {
    element.setAttribute('x', hotspot.x);
    element.setAttribute('y', hotspot.y);
  }
};

const addHotspot = (x, y) => {
  // Generate unique ID
  const id = `hotspot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Create hotspot object
  const hotspot = {
    x: x !== undefined ? x : 50,
    y: y !== undefined ? y : 50,
    id
  };

  // Add to hotspots array
  hotspots.push(hotspot);

  // Create folder for this hotspot in hotspots folder
  const folder = hotspotsFolder.addFolder({
    title: `hotspot ${hotspots.length}`,
    expanded: true
  });

  // Add x/y controls with update callback
  folder
    .addBinding(hotspot, 'x', {
      min: 0,
      max: 100,
      step: 0.1,
      label: 'x(%)'
    })
    .on('change', () => updateHotspotPosition(hotspot));

  folder
    .addBinding(hotspot, 'y', {
      min: 0,
      max: 100,
      step: 0.1,
      label: 'y(%)'
    })
    .on('change', () => updateHotspotPosition(hotspot));

  // Store folder reference
  hotspotControls.set(id, folder);

  // Create DOM element
  const li = document.createElement('li');
  li.innerHTML = `
    <product-hotspot data-id="${id}" x="${hotspot.x}" y="${hotspot.y}">
      <button data-action="open-hotspot" aria-label="Open hotspot"></button>
      <dialog>
        <div>
          <img src="https://assets.codepen.io/605876/the-cap-floating-shot.png" alt="" />
          <div class="product-info">
            <header>
              <h2>Kotn Ultra Limited Edition "The Cap"</h2>
              <span>One size</span>
            </header>
            <p>$${Math.floor(Math.random() * 1000)}.00 <s>$999.00</s></p>
          </div>
          <button aria-label="Add to cart">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="size-6">
              <path d="M2.25 2.25a.75.75 0 0 0 0 1.5h1.386c.17 0 .318.114.362.278l2.558 9.592a3.752 3.752 0 0 0-2.806 3.63c0 .414.336.75.75.75h15.75a.75.75 0 0 0 0-1.5H5.378A2.25 2.25 0 0 1 7.5 15h11.218a.75.75 0 0 0 .674-.421 60.358 60.358 0 0 0 2.96-7.228.75.75 0 0 0-.525-.965A60.864 60.864 0 0 0 5.68 4.509l-.232-.867A1.875 1.875 0 0 0 3.636 2.25H2.25ZM3.75 20.25a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0ZM16.5 20.25a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Z" />
            </svg>
          </button>
        </div>
      </dialog>
      <button data-action="quick-add" aria-label="Quick add product to cart"></button>
    </product-hotspot>
  `;

  // Add to DOM
  document.querySelector('.hotspot-list').appendChild(li);
};

const popHotspot = () => {
  if (hotspots.length === 0) return;

  // Remove last hotspot
  const lastHotspot = hotspots.pop();

  // Remove from ctrl panel
  const folder = hotspotControls.get(lastHotspot.id);
  if (folder) {
    folder.dispose();
    hotspotControls.delete(lastHotspot.id);
  }

  // Remove from DOM
  const element = document.querySelector(`[data-id="${lastHotspot.id}"]`);
  if (element && element.parentElement) {
    element.parentElement.remove();
  }
};

class ProductHotspot extends HTMLElement {
  constructor() {
    super();
    this.button = null;
    this.quickAddButton = null;
    this.dialog = null;
  }

  static get observedAttributes() {
    return ['x', 'y'];
  }

  calculateDialogPlacement() {
    // Spacing constants
    const BUTTON_GAP = 10; // Gap between button and dialog
    const CONTAINER_GAP = 10; // Gap from container edges
    const TOTAL_GAP = BUTTON_GAP + CONTAINER_GAP;

    // Get container bounds
    const container = this.closest('[role="group"]');
    const containerRect = container.getBoundingClientRect();

    // Get button dimensions
    const buttonRect = this.button.getBoundingClientRect();

    // To get dialog dimensions, we need to temporarily show it invisibly
    // Show dialog invisibly to measure it
    this.dialog.style.visibility = 'hidden';
    this.dialog.style.display = 'block';
    this.dialog.style.transform = 'none';
    this.dialog.removeAttribute('data-placement');

    const dialogRect = this.dialog.getBoundingClientRect();
    const dialogWidth = dialogRect.width;
    const dialogHeight = dialogRect.height;

    // Reset dialog state
    this.dialog.style.removeProperty('display');
    this.dialog.style.removeProperty('visibility');
    this.dialog.style.removeProperty('transform');
    // Calculate button position relative to container
    const buttonLeft = buttonRect.left - containerRect.left;
    const buttonRight = buttonRect.right - containerRect.left;
    const buttonTop = buttonRect.top - containerRect.top;
    const buttonBottom = buttonRect.bottom - containerRect.top;

    // Calculate available space
    const spaceRight = containerRect.width - buttonRight - CONTAINER_GAP;
    const spaceLeft = buttonLeft - CONTAINER_GAP;

    // Determine horizontal placement
    let x = 'right';

    if (spaceRight >= dialogWidth + BUTTON_GAP) {
      x = 'right';
    } else if (spaceLeft >= dialogWidth + BUTTON_GAP) {
      x = 'left';
    } else {
      x = 'center';
    }

    // Determine vertical placement
    let y = 'bottom';

    if (x !== 'center') {
      // For side positioning: check if dialog would be too close to bottom
      const dialogEndPosition = buttonTop + dialogHeight;

      if (dialogEndPosition > containerRect.height - CONTAINER_GAP * 2) {
        y = 'top'; // Bottom-align the dialog with button
      } else {
        y = 'bottom'; // Top-align the dialog with button (default)
      }
    } else {
      // For center horizontal: position below or above button
      if (containerRect.height - buttonBottom >= dialogHeight + TOTAL_GAP) {
        y = 'bottom';
      } else if (buttonTop >= dialogHeight + TOTAL_GAP) {
        y = 'top';
      } else {
        // If neither fits well, choose based on button position
        y = buttonTop < containerRect.height / 2 ? 'bottom' : 'top';
      }
    }

    // Set placement data attribute
    this.dialog.dataset.placement = `${x},${y}`;

    // Return a promise that resolves after a few ticks to ensure styles are applied
    return new Promise(resolve => setTimeout(resolve, 100));
  }

  showDialog = async () => {
    await this.calculateDialogPlacement();
    this.dialog.dataset.showing = 'true';
    this.dialog.show();
    document.body.addEventListener('click', this.lightdismiss);
    document.body.addEventListener('keydown', this.lightdismiss);
    document.body.addEventListener('keyup', this.lightdismiss);
    this.dialog.addEventListener('pointerleave', this.handlePointerLeave);
  };

  closeDialog = async () => {
    this.dialog.dataset.closing = 'true';
    this.dialog.close();
    document.body.removeEventListener('click', this.lightdismiss);
    document.body.removeEventListener('keydown', this.lightdismiss);
    document.body.removeEventListener('keyup', this.lightdismiss);
    this.dialog.removeEventListener('pointerleave', this.handlePointerLeave);
    // we need to use a data-attribute to keep transition-behavior working only when open
    const animations = this.dialog.getAnimations({ subtree: true });
    await Promise.allSettled(animations.map(a => a.finished));
    if (!this.dialog.open) {
      delete this.dialog.dataset.showing;
      delete this.dialog.dataset.closing;
      delete this.dialog.dataset.placement;
    }
  };

  lightdismiss = event => {
    if (
      (event.type === 'click' &&
        event.target !== this.dialog &&
        event.target !== this.button &&
        event.target.closest('dialog') !== this.dialog) ||
      (event.type === 'keydown' && event.key === 'Escape') ||
      (event.type === 'keyup' &&
        !this.dialog.matches(':is(:focus, :focus-visible, :focus-within)'))
    ) {
      this.closeDialog();
      if (event.type === 'keydown') this.button.focus();
    }
  };
  timer = null;
  handlePointerLeave = e => {
    // const list = document.querySelector('ul.hotspot-list')
    if (
      ((e.target === this.button &&
        e.relatedTarget !== this.dialog &&
        e.relatedTarget.closest('dialog') === null) ||
        (e.target === this.dialog && e.relatedTarget !== this.button)) &&
      this.dialog.matches('[open]')
    ) {
      // console.info(e.relatedTarget, e.target, e.currentTarget, this.dialog.matches(':hover'), list.matches(':hover'))
      this.closeDialog();
    }
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.button.removeEventListener('poinerleave', this.handlePointerLeave);
    this.dialog.removeEventListener('poinerleave', this.handlePointerLeave);
  };

  connectedCallback() {
    // Find child button and dialog
    this.button = this.querySelector('button[data-action="open-hotspot"]');
    this.quickAddButton = this.querySelector('button[data-action="quick-add"]');
    this.dialog = this.querySelector('dialog');

    if (this.button && this.dialog) {
      // Add click handler to open dialog
      this.button.addEventListener('click', event => {
        if (event.detail === 0) this.showDialog();
      });
      // handle the pointer activation by potentially delaying the pointer movement
      this.button.addEventListener('pointerenter', () => {
        if (this.dialog.matches('[open]')) return console.info('already open');
        this.timer = setTimeout(() => {
          this.showDialog();
        }, 120);
        this.button.addEventListener('pointerleave', this.handlePointerLeave);
      });
    }
    if (this.quickAddButton) {
      this.quickAddButton.addEventListener('click', () => {
        alert('quick add item to cart');
      });
    }
    // Set initial CSS custom properties
    this.updatePosition();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'x' || name === 'y') {
      this.updatePosition();
    }
  }

  updatePosition() {
    const x = this.getAttribute('x') || 50;
    const y = this.getAttribute('y') || 50;
    if (this.dialog?.matches('[open]')) this.dialog.close();
    // Set on self
    this.style.setProperty('--hotspot-x', x);
    this.style.setProperty('--hotspot-y', y);
  }

  disconnectedCallback() {
    // Clean up event listeners if needed
    if (this.button) {
      this.button.removeEventListener('click', this.handleButtonClick);
    }
  }
}

// Register custom element
customElements.define('product-hotspot', ProductHotspot);

ctrl.addButton({ title: 'add hotspot' }).on('click', addHotspot);
ctrl.addButton({ title: 'pop hotspot' }).on('click', popHotspot);

ctrl.addBinding(config, 'usetriangle', {
  label: 'use ▲'
});
showTriangle = ctrl.addBinding(config, 'showtriangle', {
  disabled: !config.usetriangle,
  label: 'show ▲'
});
ctrl.addBinding(config, 'details');
ctrl.addBinding(config, 'theme', {
  label: 'theme',
  options: {
    system: 'system',
    light: 'light',
    dark: 'dark'
  }
});

ctrl.on('change', sync);
update();

// Add initial hotspot
addHotspot(50, 45);
addHotspot(35, 30);
addHotspot(94, 70);

// make tweakpane panel draggable
const tweakClass = 'div.tp-dfwv';
const d = Draggable.create(tweakClass, {
  type: 'x,y',
  allowEventDefault: true,
  trigger: tweakClass + ' button.tp-rotv_b'
});
document.querySelector(tweakClass).addEventListener('dblclick', () => {
  gsap.to(tweakClass, {
    x: `+=${d[0].x * -1}`,
    y: `+=${d[0].y * -1}`,
    onComplete: () => {
      gsap.set(tweakClass, { clearProps: 'all' });
    }
  });
});
