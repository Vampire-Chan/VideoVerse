import React, { useState } from 'react';
import { Container, Card, Form, Button, Row, Col, Accordion } from 'react-bootstrap';
import { useTheme } from '../context/ThemeContext';
import { useThemeCustomizer } from '../context/ThemeCustomizerContext';
import styles from './SettingsPage.module.css';

const SettingsPage: React.FC = () => {
  const { theme, themeMode, setThemeMode } = useTheme();
  const { colors, updateColors, resetTheme, applyPreset } = useThemeCustomizer();
  const [autoplay, setAutoplay] = useState(localStorage.getItem('autoplay') === 'true');
  const [quality, setQuality] = useState(localStorage.getItem('preferredQuality') || 'auto');
  const [notifications, setNotifications] = useState(localStorage.getItem('notifications') !== 'false');

  const colorPresets = [
    { name: 'Blue', key: 'blue', primary: '#007bff', accent: '#00d4ff' },
    { name: 'Purple', key: 'purple', primary: '#6f42c1', accent: '#b794f6' },
    { name: 'Pink', key: 'pink', primary: '#e83e8c', accent: '#ff6b9d' },
    { name: 'Green', key: 'green', primary: '#28a745', accent: '#6bcf7f' },
    { name: 'Orange', key: 'orange', primary: '#fd7e14', accent: '#ffa94d' },
    { name: 'Red', key: 'red', primary: '#dc3545', accent: '#ff6b6b' },
    { name: 'Cyan', key: 'cyan', primary: '#17a2b8', accent: '#4ecdc4' },
    { name: 'Dark', key: 'dark', primary: '#343a40', accent: '#6c757d' },
  ];

  const gradientPresets = [
    { name: 'None', value: 'none', gradient: 'linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%)' },
    { name: 'Blue Wave', value: 'blue', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
    { name: 'Purple Dream', value: 'purple', gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
    { name: 'Sunset', value: 'sunset', gradient: 'linear-gradient(135deg, #ff9a56 0%, #ff6a88 50%, #ff99ac 100%)' },
    { name: 'Ocean', value: 'ocean', gradient: 'linear-gradient(135deg, #2af598 0%, #009efd 100%)' },
    { name: 'Night Sky', value: 'night', gradient: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)' },
    { name: 'Rose', value: 'rose', gradient: 'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)' },
    { name: 'Cyber', value: 'cyber', gradient: 'linear-gradient(135deg, #00f260 0%, #0575e6 100%)' },
    { name: 'Space', value: 'space', gradient: 'linear-gradient(135deg, #000428 0%, #004e92 100%)' },
    { name: 'Custom', value: 'custom', gradient: `linear-gradient(135deg, ${colors.customGradientStart} 0%, ${colors.customGradientEnd} 100%)` },
  ];

  const handleAutoplayChange = (value: boolean) => {
    setAutoplay(value);
    localStorage.setItem('autoplay', String(value));
  };

  const handleQualityChange = (value: string) => {
    setQuality(value);
    localStorage.setItem('preferredQuality', value);
  };

  const handleNotificationsChange = (value: boolean) => {
    setNotifications(value);
    localStorage.setItem('notifications', String(value));
  };

  return (
    <Container className="mt-4 mb-5">
      <h1 className="mb-4">
        <i className="bi bi-gear-fill me-2"></i>Settings
      </h1>

      <Row>
        <Col lg={9}>
          {/* App Theme Section */}
          <Card className={`mb-4 ${styles.settingsCard}`}>
            <Card.Body>
              <h5 className="mb-4">
                <i className="bi bi-palette-fill me-2"></i>App Theme
              </h5>

              {/* Base Theme Selection */}
              <h6 className="mb-3">Theme Mode</h6>
              <Form.Group className="mb-3">
                <div className={styles.themeOptions}>
                  <div 
                    className={`${styles.themeOption} ${themeMode === 'light' ? styles.active : ''}`}
                    onClick={() => setThemeMode('light')}
                  >
                    <div className={styles.themePreview} style={{ background: '#fff' }}>
                      <div style={{ background: '#0066ff', height: '8px', borderRadius: '4px' }}></div>
                      <div style={{ background: '#e5e5e5', height: '20px', marginTop: '8px', borderRadius: '4px' }}></div>
                      <div style={{ background: '#f0f0f0', height: '40px', marginTop: '8px', borderRadius: '4px' }}></div>
                    </div>
                    <p className="mb-0 mt-2"><i className="bi bi-sun me-1"></i>Light</p>
                  </div>
                  <div 
                    className={`${styles.themeOption} ${themeMode === 'dark' ? styles.active : ''}`}
                    onClick={() => setThemeMode('dark')}
                  >
                    <div className={styles.themePreview} style={{ background: '#1a1a1a' }}>
                      <div style={{ background: '#3ea6ff', height: '8px', borderRadius: '4px' }}></div>
                      <div style={{ background: '#2a2a2a', height: '20px', marginTop: '8px', borderRadius: '4px' }}></div>
                      <div style={{ background: '#252525', height: '40px', marginTop: '8px', borderRadius: '4px' }}></div>
                    </div>
                    <p className="mb-0 mt-2"><i className="bi bi-moon me-1"></i>Dark</p>
                  </div>
                  <div 
                    className={`${styles.themeOption} ${themeMode === 'system' ? styles.active : ''}`}
                    onClick={() => setThemeMode('system')}
                  >
                    <div className={styles.themePreview} style={{ 
                      background: 'linear-gradient(135deg, #fff 0%, #fff 50%, #1a1a1a 50%, #1a1a1a 100%)'
                    }}>
                      <div style={{ background: '#0066ff', height: '8px', borderRadius: '4px', width: '50%' }}></div>
                      <div style={{ background: '#3ea6ff', height: '8px', borderRadius: '4px', width: '50%', marginLeft: '50%', marginTop: '-8px' }}></div>
                      <div style={{ background: '#e5e5e5', height: '20px', marginTop: '8px', borderRadius: '4px', width: '50%' }}></div>
                      <div style={{ background: '#2a2a2a', height: '20px', marginTop: '-20px', marginLeft: '50%', borderRadius: '4px', width: '50%' }}></div>
                    </div>
                    <p className="mb-0 mt-2"><i className="bi bi-laptop me-1"></i>System</p>
                  </div>
                </div>
                <small className="text-muted d-block mt-2">
                  {themeMode === 'system' && (
                    <>
                      <i className="bi bi-info-circle me-1"></i>
                      Currently using <strong>{theme}</strong> theme (system preference)
                    </>
                  )}
                  {themeMode !== 'system' && (
                    <>Choose your preferred theme or follow system preferences</>
                  )}
                </small>
              </Form.Group>

              <hr className="my-4" />

              {/* Advanced Customization Accordion */}
              <Accordion>
                <Accordion.Item eventKey="0">
                  <Accordion.Header>
                    <i className="bi bi-sliders me-2"></i>
                    <strong>Advanced Customization</strong>
                  </Accordion.Header>
                  <Accordion.Body>
                    
                    {/* Color Presets */}
                    <div className="mb-4 pb-4 border-bottom">
                      <h6 className="mb-3">
                        <i className="bi bi-palette me-2"></i>Color Presets
                      </h6>
                      <div className={styles.colorPresets}>
                        {colorPresets.map((preset) => (
                          <button
                            key={preset.key}
                            className={styles.colorPresetBtn}
                            style={{
                              background: `linear-gradient(135deg, ${preset.primary} 0%, ${preset.accent} 100%)`,
                            }}
                            onClick={() => applyPreset(preset.key)}
                            title={preset.name}
                          >
                            <span>{preset.name}</span>
                          </button>
                        ))}
                      </div>
                      
                      <Row className="mt-3">
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label>Primary Color</Form.Label>
                            <div className={styles.colorPickerWrapper}>
                              <input
                                type="color"
                                value={colors.primary}
                                onChange={(e) => updateColors({ primary: e.target.value })}
                                className={styles.colorPicker}
                              />
                              <Form.Control
                                type="text"
                                value={colors.primary}
                                onChange={(e) => updateColors({ primary: e.target.value })}
                                className={styles.colorInput}
                              />
                            </div>
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label>Accent Color</Form.Label>
                            <div className={styles.colorPickerWrapper}>
                              <input
                                type="color"
                                value={colors.accent}
                                onChange={(e) => updateColors({ accent: e.target.value })}
                                className={styles.colorPicker}
                              />
                              <Form.Control
                                type="text"
                                value={colors.accent}
                                onChange={(e) => updateColors({ accent: e.target.value })}
                                className={styles.colorInput}
                              />
                            </div>
                          </Form.Group>
                        </Col>
                      </Row>
                    </div>

                    {/* Background Gradient */}
                    <div className="mb-4 pb-4 border-bottom">
                      <h6 className="mb-3">
                        <i className="bi bi-image me-2"></i>Background Gradient
                      </h6>
                      <div className={styles.gradientGrid}>
                        {gradientPresets.map((preset) => (
                          <div
                            key={preset.value}
                            className={`${styles.gradientPreview} ${colors.gradientBackground === preset.value ? styles.active : ''}`}
                            style={{ background: preset.gradient }}
                            onClick={() => updateColors({ gradientBackground: preset.value as any })}
                            title={preset.name}
                          >
                            <span className={styles.gradientName}>{preset.name}</span>
                            {colors.gradientBackground === preset.value && (
                              <i className="bi bi-check-circle-fill"></i>
                            )}
                          </div>
                        ))}
                      </div>

                      {colors.gradientBackground === 'custom' && (
                        <Row className="mt-3">
                          <Col md={6}>
                            <Form.Group className="mb-3">
                              <Form.Label>Gradient Start</Form.Label>
                              <div className={styles.colorPickerWrapper}>
                                <input
                                  type="color"
                                  value={colors.customGradientStart}
                                  onChange={(e) => updateColors({ customGradientStart: e.target.value })}
                                  className={styles.colorPicker}
                                />
                                <Form.Control
                                  type="text"
                                  value={colors.customGradientStart}
                                  onChange={(e) => updateColors({ customGradientStart: e.target.value })}
                                />
                              </div>
                            </Form.Group>
                          </Col>
                          <Col md={6}>
                            <Form.Group className="mb-3">
                              <Form.Label>Gradient End</Form.Label>
                              <div className={styles.colorPickerWrapper}>
                                <input
                                  type="color"
                                  value={colors.customGradientEnd}
                                  onChange={(e) => updateColors({ customGradientEnd: e.target.value })}
                                  className={styles.colorPicker}
                                />
                                <Form.Control
                                  type="text"
                                  value={colors.customGradientEnd}
                                  onChange={(e) => updateColors({ customGradientEnd: e.target.value })}
                                />
                              </div>
                            </Form.Group>
                          </Col>
                        </Row>
                      )}
                    </div>

                    {/* Card & Button Styles */}
                    <div className="mb-4 pb-4 border-bottom">
                      <h6 className="mb-3">
                        <i className="bi bi-box me-2"></i>Card & Button Styles
                      </h6>
                      
                      <Form.Group className="mb-3">
                        <Form.Label>Card Style</Form.Label>
                        <div className={styles.effectButtons}>
                          {['default', 'glass', 'gradient', 'bordered', 'shadow'].map((style) => (
                            <button
                              key={style}
                              className={`${styles.effectBtn} ${colors.cardStyle === style ? styles.active : ''}`}
                              onClick={() => updateColors({ cardStyle: style as any })}
                            >
                              {style.charAt(0).toUpperCase() + style.slice(1)}
                            </button>
                          ))}
                        </div>
                      </Form.Group>

                      <Form.Group className="mb-3">
                        <Form.Label>Card Hover Effect</Form.Label>
                        <div className={styles.effectButtons}>
                          {['float', 'glow', 'tilt', 'scale', 'none'].map((effect) => (
                            <button
                              key={effect}
                              className={`${styles.effectBtn} ${colors.cardHoverEffect === effect ? styles.active : ''}`}
                              onClick={() => updateColors({ cardHoverEffect: effect as any })}
                            >
                              {effect.charAt(0).toUpperCase() + effect.slice(1)}
                            </button>
                          ))}
                        </div>
                      </Form.Group>

                      <Form.Group className="mb-3">
                        <Form.Label>Button Style</Form.Label>
                        <div className={styles.effectButtons}>
                          {['solid', 'gradient', 'glass', 'neon', 'outline'].map((style) => (
                            <button
                              key={style}
                              className={`${styles.effectBtn} ${colors.buttonStyle === style ? styles.active : ''}`}
                              onClick={() => updateColors({ buttonStyle: style as any })}
                            >
                              {style.charAt(0).toUpperCase() + style.slice(1)}
                            </button>
                          ))}
                        </div>
                      </Form.Group>

                      <Form.Group className="mb-0">
                        <Form.Label>Button Hover Effect</Form.Label>
                        <div className={styles.effectButtons}>
                          {['lift', 'glow', 'scale', 'ripple', 'none'].map((effect) => (
                            <button
                              key={effect}
                              className={`${styles.effectBtn} ${colors.buttonHoverEffect === effect ? styles.active : ''}`}
                              onClick={() => updateColors({ buttonHoverEffect: effect as any })}
                            >
                              {effect.charAt(0).toUpperCase() + effect.slice(1)}
                            </button>
                          ))}
                        </div>
                      </Form.Group>
                    </div>

                    {/* Animations & Effects */}
                    <div className="mb-4 pb-4 border-bottom">
                      <h6 className="mb-3">
                        <i className="bi bi-stars me-2"></i>Animations & Effects
                      </h6>
                      
                      <Form.Group className="mb-3">
                        <Form.Label>Animation Speed</Form.Label>
                        <div className={styles.effectButtons}>
                          {['slow', 'normal', 'fast'].map((speed) => (
                            <button
                              key={speed}
                              className={`${styles.effectBtn} ${colors.animationSpeed === speed ? styles.active : ''}`}
                              onClick={() => updateColors({ animationSpeed: speed as any })}
                            >
                              {speed.charAt(0).toUpperCase() + speed.slice(1)}
                            </button>
                          ))}
                        </div>
                      </Form.Group>

                      <Form.Group className="mb-3">
                        <Form.Label>Image Hover Effect</Form.Label>
                        <div className={styles.effectButtons}>
                          {['zoom', 'brightness', 'blur', 'scale', 'none'].map((effect) => (
                            <button
                              key={effect}
                              className={`${styles.effectBtn} ${colors.imageHoverEffect === effect ? styles.active : ''}`}
                              onClick={() => updateColors({ imageHoverEffect: effect as any })}
                            >
                              {effect.charAt(0).toUpperCase() + effect.slice(1)}
                            </button>
                          ))}
                        </div>
                      </Form.Group>

                      <div className={styles.togglesGrid}>
                        <div className={styles.toggleItem}>
                          <div>
                            <div className="fw-semibold">Animations</div>
                            <small className="text-muted">Global animations</small>
                          </div>
                          <Form.Check 
                            type="switch"
                            checked={colors.enableAnimations}
                            onChange={(e) => updateColors({ enableAnimations: e.target.checked })}
                          />
                        </div>
                        
                        <div className={styles.toggleItem}>
                          <div>
                            <div className="fw-semibold">Transitions</div>
                            <small className="text-muted">Smooth transitions</small>
                          </div>
                          <Form.Check 
                            type="switch"
                            checked={colors.enableTransitions}
                            onChange={(e) => updateColors({ enableTransitions: e.target.checked })}
                          />
                        </div>

                        <div className={styles.toggleItem}>
                          <div>
                            <div className="fw-semibold">Floating Effect</div>
                            <small className="text-muted">Floating animation</small>
                          </div>
                          <Form.Check 
                            type="switch"
                            checked={colors.enableFloating}
                            onChange={(e) => updateColors({ enableFloating: e.target.checked })}
                          />
                        </div>

                        <div className={styles.toggleItem}>
                          <div>
                            <div className="fw-semibold">Shimmer Effect</div>
                            <small className="text-muted">Shimmer animations</small>
                          </div>
                          <Form.Check 
                            type="switch"
                            checked={colors.enableShimmer}
                            onChange={(e) => updateColors({ enableShimmer: e.target.checked })}
                          />
                        </div>

                        <div className={styles.toggleItem}>
                          <div>
                            <div className="fw-semibold">Glitter Effect</div>
                            <small className="text-muted">Sparkle effects</small>
                          </div>
                          <Form.Check 
                            type="switch"
                            checked={colors.enableGlitter}
                            onChange={(e) => updateColors({ enableGlitter: e.target.checked })}
                          />
                        </div>

                        <div className={styles.toggleItem}>
                          <div>
                            <div className="fw-semibold">Pulse Effect</div>
                            <small className="text-muted">Pulsing animations</small>
                          </div>
                          <Form.Check 
                            type="switch"
                            checked={colors.enablePulse}
                            onChange={(e) => updateColors({ enablePulse: e.target.checked })}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Mouse & Click Effects */}
                    <div className="mb-3">
                      <h6 className="mb-3">
                        <i className="bi bi-cursor me-2"></i>Mouse & Click Effects
                      </h6>
                      
                      <Form.Group className="mb-3">
                        <Form.Label>Click Effect</Form.Label>
                        <div className={styles.effectButtons}>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'none' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'none' })}
                          >
                            🚫 None
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'particles' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'particles' })}
                          >
                            ⚡ Particles
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'fireworks' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'fireworks' })}
                          >
                            🎆 Fireworks
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'snow' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'snow' })}
                          >
                            ❄️ Snow
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'rain' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'rain' })}
                          >
                            🌧️ Rain
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'fire' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'fire' })}
                          >
                            🔥 Fire
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'sparkles' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'sparkles' })}
                          >
                            ✨ Sparkles
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'hearts' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'hearts' })}
                          >
                            ❤️ Hearts
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'bubbles' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'bubbles' })}
                          >
                            🫧 Bubbles
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'leaves' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'leaves' })}
                          >
                            🍂 Leaves
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'butterflies' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'butterflies' })}
                          >
                            🦋 Butterflies
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.clickEffect === 'stars' ? styles.active : ''}`}
                            onClick={() => updateColors({ clickEffect: 'stars' })}
                          >
                            ⭐ Stars
                          </button>
                        </div>
                      </Form.Group>

                      <Form.Group className="mb-0">
                        <Form.Label>Mouse Trail Effect</Form.Label>
                        <div className={styles.effectButtons}>
                          <button
                            className={`${styles.effectBtn} ${colors.mouseTrailEffect === 'none' ? styles.active : ''}`}
                            onClick={() => updateColors({ mouseTrailEffect: 'none' })}
                          >
                            🚫 None
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.mouseTrailEffect === 'particles' ? styles.active : ''}`}
                            onClick={() => updateColors({ mouseTrailEffect: 'particles' })}
                          >
                            ⚡ Particles
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.mouseTrailEffect === 'sparkles' ? styles.active : ''}`}
                            onClick={() => updateColors({ mouseTrailEffect: 'sparkles' })}
                          >
                            ✨ Sparkles
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.mouseTrailEffect === 'stars' ? styles.active : ''}`}
                            onClick={() => updateColors({ mouseTrailEffect: 'stars' })}
                          >
                            ⭐ Stars
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.mouseTrailEffect === 'fire' ? styles.active : ''}`}
                            onClick={() => updateColors({ mouseTrailEffect: 'fire' })}
                          >
                            🔥 Fire
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.mouseTrailEffect === 'rain' ? styles.active : ''}`}
                            onClick={() => updateColors({ mouseTrailEffect: 'rain' })}
                          >
                            🌧️ Rain
                          </button>
                          <button
                            className={`${styles.effectBtn} ${colors.mouseTrailEffect === 'snow' ? styles.active : ''}`}
                            onClick={() => updateColors({ mouseTrailEffect: 'snow' })}
                          >
                            ❄️ Snow
                          </button>
                        </div>
                      </Form.Group>
                    </div>

                    <div className="text-end mt-4">
                      <Button variant="outline-danger" onClick={resetTheme}>
                        <i className="bi bi-arrow-counterclockwise me-2"></i>
                        Reset All Themes
                      </Button>
                    </div>

                  </Accordion.Body>
                </Accordion.Item>
              </Accordion>

            </Card.Body>
          </Card>

          {/* Playback Settings */}
          <Card className={`mb-4 ${styles.settingsCard}`}>
            <Card.Body>
              <h5 className="mb-3">
                <i className="bi bi-play-circle me-2"></i>Playback
              </h5>
              <Form.Group className="mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <Form.Label className="mb-0">Autoplay</Form.Label>
                    <p className="text-muted small mb-0">Automatically play next video</p>
                  </div>
                  <Form.Check 
                    type="switch"
                    checked={autoplay}
                    onChange={(e) => handleAutoplayChange(e.target.checked)}
                  />
                </div>
              </Form.Group>

              <Form.Group className="mb-0">
                <Form.Label>Preferred Quality</Form.Label>
                <Form.Select 
                  value={quality} 
                  onChange={(e) => handleQualityChange(e.target.value)}
                >
                  <option value="auto">Auto</option>
                  <option value="2160p">4K (2160p)</option>
                  <option value="1440p">2K (1440p)</option>
                  <option value="1080p">1080p</option>
                  <option value="720p">720p</option>
                  <option value="480p">480p</option>
                  <option value="360p">360p</option>
                </Form.Select>
              </Form.Group>
            </Card.Body>
          </Card>

          {/* Notifications */}
          <Card className={`mb-4 ${styles.settingsCard}`}>
            <Card.Body>
              <h5 className="mb-3">
                <i className="bi bi-bell me-2"></i>Notifications
              </h5>
              <Form.Group className="mb-0">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <Form.Label className="mb-0">Enable Notifications</Form.Label>
                    <p className="text-muted small mb-0">Receive notifications for new content</p>
                  </div>
                  <Form.Check 
                    type="switch"
                    checked={notifications}
                    onChange={(e) => handleNotificationsChange(e.target.checked)}
                  />
                </div>
              </Form.Group>
            </Card.Body>
          </Card>

          {/* Privacy & Data */}
          <Card className={`mb-4 ${styles.settingsCard}`}>
            <Card.Body>
              <h5 className="mb-3">
                <i className="bi bi-shield-check me-2"></i>Privacy & Data
              </h5>
              <Button variant="outline-primary" className="me-2 mb-2">Clear Watch History</Button>
              <Button variant="outline-primary" className="mb-2">Clear Search History</Button>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={3}>
          <Card className={styles.infoCard}>
            <Card.Body>
              <h6><i className="bi bi-info-circle me-2"></i>About Customization</h6>
              <p className="small text-muted">
                Personalize your experience with comprehensive theme options. All settings are saved automatically 
                and apply across the entire application.
              </p>
              <hr />
              <h6><i className="bi bi-lightbulb me-2"></i>Tips</h6>
              <ul className="small text-muted ps-3">
                <li>Use presets for quick theme changes</li>
                <li>Combine gradient backgrounds with custom colors</li>
                <li>Try mouse trails and click effects for fun interactions</li>
                <li>Disable animations for better performance</li>
                <li>System theme automatically adapts to your OS</li>
              </ul>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default SettingsPage;
