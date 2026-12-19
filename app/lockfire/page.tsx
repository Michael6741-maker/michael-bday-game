'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '../lib/auth';
import './lockfire.css';

/**
 * Lockfire — mouse-lock arena shooter.
 * The Three.js engine mounts only in the browser; static export prerenders the shell.
 */
export default function LockfirePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getCurrentUser()) {
      router.push('/login');
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!ready) return;
    let stop = () => {};
    let cancelled = false;
    Promise.all([import('./engine/game.js'), import('./net')]).then(([mod, net]) => {
      if (cancelled) return;
      const dispose = mod.startApp(net);
      stop = typeof dispose === 'function' ? dispose : () => {};
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <div id="lockfire-root">
      <canvas id="game" />

      <div id="menu" className="screen">
        <div className="menu-card">
          <p className="eyebrow">Mouse-lock arena shooter</p>
          <h1>LOCKFIRE</h1>
          <p className="lede">
            Click deploy to capture the mouse. WASD move, Shift sprint, C crouch or slide, Space jump, F fists, R reload, right click scopes.
          </p>

          <div className="menu-grid">
            <label>
              Map
              <select id="map-select" />
            </label>
            <label>
              Starting weapon
              <select id="weapon-select" />
            </label>
            <label>
              Sensitivity
              <input id="sens" type="range" min="0.4" max="2.4" step="0.05" defaultValue="1" />
            </label>
            <label>
              Volume
              <input id="vol" type="range" min="0" max="1" step="0.05" defaultValue="0.7" />
            </label>
          </div>

          <div className="skin-row" id="skin-row" />
          <button id="deploy" className="primary" type="button">
            Deploy solo
          </button>
          <div className="fight-panel">
            <button id="host-fight" type="button">
              Host a fight
            </button>
            <p className="hint">Other accounts can join your fight and shoot back.</p>
            <div id="fight-list" className="fight-list" />
            <p id="fight-status" className="hint" />
          </div>
          <p className="hint">
            Arsenal includes rifles, throwables, melee, gadgets, and infinite-ammo minigun. Medkit skins: Medkitty and Medpuppy. Sniper: Light Fifty. Revolver: Voidvolver.
          </p>
          <a className="games-link" href="/">
            All games
          </a>
        </div>
      </div>

      <div id="hud" className="hidden">
        <div id="crosshair" aria-hidden="true" />
        <div id="hitmarker" className="hidden">
          ×
        </div>
        <div className="hud-top">
          <div id="map-name">Arena</div>
          <div id="wave-label">Wave 1</div>
          <div id="fighters">Solo</div>
          <div id="score-label">Score 0</div>
        </div>
        <div className="hud-bottom">
          <div className="stat">
            <span>Health</span>
            <div className="bar">
              <i id="hp-bar" />
            </div>
            <strong id="hp-text">100</strong>
          </div>
          <div className="weapon-readout">
            <div id="weapon-name">Assault Rifle</div>
            <div id="ammo-mag">30</div>
            <div id="ammo-reserve">120</div>
          </div>
        </div>
        <div id="killfeed" />
        <div id="lock-banner" className="hidden">
          Click to lock mouse
        </div>
        <div id="reload-banner" className="hidden">
          Reloading
        </div>
      </div>

      <div id="wheel" className="hidden">
        <div className="wheel-card">
          <h2>Arsenal</h2>
          <div id="wheel-grid" />
        </div>
      </div>

      <div id="pause" className="screen hidden">
        <div className="menu-card compact">
          <h2>Paused</h2>
          <p>Mouse unlocked. Resume to lock again.</p>
          <button id="resume" className="primary" type="button">
            Resume
          </button>
          <button id="quit" type="button">
            Return to menu
          </button>
        </div>
      </div>

      <div id="scope-overlay" className="hidden">
        <div className="scope-ring" />
        <div className="scope-cross">
          <i className="h" />
          <i className="v" />
          <i className="dot" />
        </div>
      </div>
      <div id="optic-overlay" className="hidden">
        <div className="optic-ring" />
      </div>
      <div id="iron-overlay" className="hidden">
        <i className="rear" />
        <i className="front" />
      </div>
      <div id="ads-reticle" className="hidden" />
      <div id="flash-overlay" />
      <div id="hurt-overlay" />
      <div id="freeze-overlay" />
    </div>
  );
}
