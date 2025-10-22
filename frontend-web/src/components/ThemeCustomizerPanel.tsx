import React, { useState } from 'react';
import { Button, Offcanvas, Form } from 'react-bootstrap';
import { useThemeCustomizer } from '../context/ThemeCustomizerContext';
import './ThemeCustomizerPanel.css';

const ThemeCustomizerPanel: React.FC = () => {
  const [show, setShow] = useState(false);
  const { colors, updateColors, resetTheme } = useThemeCustomizer();

  const presetColors = [
    { name: 'Blue', primary: '#007bff', accent: '#00d4ff' },
    { name: 'Purple', primary: '#6f42c1', accent: '#b794f6' },
    { name: 'Pink', primary: '#e83e8c', accent: '#ff6b9d' },
    { name: 'Green', primary: '#28a745', accent: '#6bcf7f' },
    { name: 'Orange', primary: '#fd7e14', accent: '#ffa94d' },
    { name: 'Red', primary: '#dc3545', accent: '#ff6b6b' },
    { name: 'Cyan', primary: '#17a2b8', accent: '#4ecdc4' },
    { name: 'Yellow', primary: '#ffc107', accent: '#ffd93d' },
  ];

  return (
    <>
      <Button
        className="theme-customizer-toggle floating-button"
        onClick={() => setShow(true)}
        title="Customize Theme"
      >
        <i className="bi bi-palette-fill"></i>
      </Button>

      <Offcanvas
        show={show}
        onHide={() => setShow(false)}
        placement="end"
        className="theme-customizer-panel"
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>
            <i className="bi bi-palette me-2"></i>
            Theme Customizer
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <div className="customizer-section">
            <h6>Color Presets</h6>
            <div className="color-presets">
              {presetColors.map((preset) => (
                <button
                  key={preset.name}
                  className="color-preset-btn"
                  style={{
                    background: `linear-gradient(135deg, ${preset.primary} 0%, ${preset.accent} 100%)`,
                  }}
                  onClick={() => updateColors({ primary: preset.primary, accent: preset.accent })}
                  title={preset.name}
                />
              ))}
            </div>
          </div>

          <div className="customizer-section">
            <h6>Custom Colors</h6>
            <Form.Group className="mb-3">
              <Form.Label>Primary Color</Form.Label>
              <div className="color-picker-wrapper">
                <input
                  type="color"
                  value={colors.primary}
                  onChange={(e) => updateColors({ primary: e.target.value })}
                  className="color-picker"
                />
                <Form.Control
                  type="text"
                  value={colors.primary}
                  onChange={(e) => updateColors({ primary: e.target.value })}
                  className="color-input"
                />
              </div>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Accent Color</Form.Label>
              <div className="color-picker-wrapper">
                <input
                  type="color"
                  value={colors.accent}
                  onChange={(e) => updateColors({ accent: e.target.value })}
                  className="color-picker"
                />
                <Form.Control
                  type="text"
                  value={colors.accent}
                  onChange={(e) => updateColors({ accent: e.target.value })}
                  className="color-input"
                />
              </div>
            </Form.Group>
          </div>

          <div className="customizer-section">
            <h6>Card Hover Effect</h6>
            <div className="effect-options">
              {(['float', 'glow', 'tilt', 'scale'] as const).map((effect) => (
                <button
                  key={effect}
                  className={`effect-btn ${colors.cardHoverEffect === effect ? 'active' : ''}`}
                  onClick={() => updateColors({ cardHoverEffect: effect })}
                >
                  {effect.charAt(0).toUpperCase() + effect.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="customizer-section">
            <h6>Button Style</h6>
            <div className="effect-options">
              {(['solid', 'gradient', 'glass', 'neon'] as const).map((style) => (
                <button
                  key={style}
                  className={`effect-btn ${colors.buttonStyle === style ? 'active' : ''}`}
                  onClick={() => updateColors({ buttonStyle: style })}
                >
                  {style.charAt(0).toUpperCase() + style.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="customizer-section">
            <h6>Animation Speed</h6>
            <div className="effect-options">
              {(['slow', 'normal', 'fast'] as const).map((speed) => (
                <button
                  key={speed}
                  className={`effect-btn ${colors.animationSpeed === speed ? 'active' : ''}`}
                  onClick={() => updateColors({ animationSpeed: speed })}
                >
                  {speed.charAt(0).toUpperCase() + speed.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="customizer-section border-0 pb-0">
            <p className="text-muted small mb-0">
              <i className="bi bi-info-circle me-2"></i>
              More customization options available in Settings
            </p>
          </div>

          <Button
            variant="outline-secondary"
            className="w-100"
            onClick={resetTheme}
          >
            <i className="bi bi-arrow-counterclockwise me-2"></i>
            Reset to Default
          </Button>
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
};

export default ThemeCustomizerPanel;
