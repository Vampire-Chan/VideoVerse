import React, { createContext, useContext, useState, useEffect } from 'react';

type GradientType = 'none' | 'blue' | 'purple' | 'sunset' | 'ocean' | 'night' | 'rose' | 'cyber' | 'space' | 'custom';

interface ThemeColors {
  // Color System
  primary: string;
  secondary: string;
  accent: string;
  
  // Background Gradient
  gradientBackground: GradientType;
  customGradientStart: string;
  customGradientEnd: string;
  
  // Card Effects
  cardHoverEffect: 'float' | 'glow' | 'tilt' | 'scale' | 'none';
  cardStyle: 'default' | 'glass' | 'gradient' | 'bordered' | 'shadow';
  
  // Button Effects
  buttonStyle: 'solid' | 'gradient' | 'glass' | 'neon' | 'outline';
  buttonHoverEffect: 'lift' | 'glow' | 'scale' | 'ripple' | 'none';
  
  // Animation Settings
  animationSpeed: 'slow' | 'normal' | 'fast';
  enableAnimations: boolean;
  enableTransitions: boolean;
  
  // Visual Effects
  enableGlitter: boolean;
  enableShimmer: boolean;
  enablePulse: boolean;
  enableFloating: boolean;
  
  // Image Effects
  imageHoverEffect: 'zoom' | 'brightness' | 'blur' | 'scale' | 'none';
  
  // Mouse & Click Effects
  clickEffect: 'none' | 'particles' | 'fireworks' | 'snow' | 'rain' | 'fire' | 'sparkles' | 'hearts' | 'bubbles' | 'leaves' | 'butterflies' | 'stars';
  mouseTrailEffect: 'none' | 'particles' | 'sparkles' | 'stars' | 'fire' | 'rain' | 'snow';
}

interface ThemeContextType {
  colors: ThemeColors;
  updateColors: (colors: Partial<ThemeColors>) => void;
  resetTheme: () => void;
  applyPreset: (preset: string) => void;
}

const defaultTheme: ThemeColors = {
  // Color System
  primary: '#007bff',
  secondary: '#6c757d',
  accent: '#00d4ff',
  
  // Background Gradient
  gradientBackground: 'none',
  customGradientStart: '#667eea',
  customGradientEnd: '#764ba2',
  
  // Card Effects
  cardHoverEffect: 'float',
  cardStyle: 'default',
  
  // Button Effects
  buttonStyle: 'gradient',
  buttonHoverEffect: 'lift',
  
  // Animation Settings
  animationSpeed: 'normal',
  enableAnimations: true,
  enableTransitions: true,
  
  // Visual Effects
  enableGlitter: false,
  enableShimmer: true,
  enablePulse: false,
  enableFloating: true,
  
  // Image Effects
  imageHoverEffect: 'zoom',
  
  // Mouse & Click Effects
  clickEffect: 'particles',
  mouseTrailEffect: 'none',
};

const ThemeCustomizerContext = createContext<ThemeContextType | undefined>(undefined);

export const useThemeCustomizer = () => {
  const context = useContext(ThemeCustomizerContext);
  if (!context) {
    throw new Error('useThemeCustomizer must be used within ThemeCustomizerProvider');
  }
  return context;
};

export const ThemeCustomizerProvider: React.FC<{ children: React.ReactNode }> = ({  children }) => {
  const [colors, setColors] = useState<ThemeColors>(() => {
    const saved = localStorage.getItem('theme-customizer');
    return saved ? JSON.parse(saved) : defaultTheme;
  });

  useEffect(() => {
    // Apply CSS custom properties
    document.documentElement.style.setProperty('--custom-primary', colors.primary);
    document.documentElement.style.setProperty('--custom-secondary', colors.secondary);
    document.documentElement.style.setProperty('--custom-accent', colors.accent);
    
    // Apply animation speed
    const speedMap = { slow: '0.5s', normal: '0.3s', fast: '0.15s' };
    document.documentElement.style.setProperty('--animation-speed', speedMap[colors.animationSpeed]);

    // Apply gradient background
    const appContainer = document.querySelector('.app-gradient-bg');
    if (appContainer) {
      // Remove all gradient classes
      appContainer.classList.remove(
        'gradient-bg-blue', 'gradient-bg-purple', 'gradient-bg-sunset', 
        'gradient-bg-ocean', 'gradient-bg-night', 'gradient-bg-rose', 
        'gradient-bg-cyber', 'gradient-bg-space', 'gradient-bg-custom'
      );
      
      // Add selected gradient class
      if (colors.gradientBackground !== 'none') {
        appContainer.classList.add(`gradient-bg-${colors.gradientBackground}`);
      }

      // Apply custom gradient colors
      if (colors.gradientBackground === 'custom') {
        document.documentElement.style.setProperty('--custom-gradient-start', colors.customGradientStart);
        document.documentElement.style.setProperty('--custom-gradient-end', colors.customGradientEnd);
      }
    }

    // Apply effect toggles to body
    document.body.classList.toggle('animations-disabled', !colors.enableAnimations);
    document.body.classList.toggle('transitions-disabled', !colors.enableTransitions);
    document.body.classList.toggle('glitter-enabled', colors.enableGlitter);
    document.body.classList.toggle('shimmer-enabled', colors.enableShimmer);
    document.body.classList.toggle('pulse-enabled', colors.enablePulse);
    document.body.classList.toggle('floating-enabled', colors.enableFloating);

    // Save to localStorage
    localStorage.setItem('theme-customizer', JSON.stringify(colors));
  }, [colors]);

  const updateColors = (newColors: Partial<ThemeColors>) => {
    setColors(prev => ({ ...prev, ...newColors }));
  };

  const resetTheme = () => {
    setColors(defaultTheme);
  };

  const applyPreset = (preset: string) => {
    const presets: Record<string, Partial<ThemeColors>> = {
      blue: {
        primary: '#007bff',
        accent: '#00d4ff',
        gradientBackground: 'blue',
      },
      purple: {
        primary: '#6f42c1',
        accent: '#b794f6',
        gradientBackground: 'purple',
      },
      pink: {
        primary: '#e83e8c',
        accent: '#ff6b9d',
        gradientBackground: 'rose',
      },
      green: {
        primary: '#28a745',
        accent: '#6bcf7f',
        gradientBackground: 'ocean',
      },
      orange: {
        primary: '#fd7e14',
        accent: '#ffa94d',
        gradientBackground: 'sunset',
      },
      red: {
        primary: '#dc3545',
        accent: '#ff6b6b',
        gradientBackground: 'rose',
      },
      cyan: {
        primary: '#17a2b8',
        accent: '#4ecdc4',
        gradientBackground: 'cyber',
      },
      dark: {
        primary: '#343a40',
        accent: '#6c757d',
        gradientBackground: 'night',
      },
    };

    if (presets[preset]) {
      updateColors(presets[preset]);
    }
  };

  return (
    <ThemeCustomizerContext.Provider value={{ colors, updateColors, resetTheme, applyPreset }}>
      {children}
    </ThemeCustomizerContext.Provider>
  );
};
