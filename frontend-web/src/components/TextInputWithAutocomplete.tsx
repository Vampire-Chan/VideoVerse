import React, { useState, useRef, useEffect } from 'react';
import { Form } from 'react-bootstrap';
import AutocompleteDropdown from './AutocompleteDropdown';
import { getAutocompleteContext } from '../utils/textParser';

interface TextInputWithAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  as?: 'input' | 'textarea';
  className?: string;
  disabled?: boolean;
}

const TextInputWithAutocomplete: React.FC<TextInputWithAutocompleteProps> = ({
  value,
  onChange,
  onKeyDown,
  placeholder,
  maxLength,
  rows = 3,
  as = 'textarea',
  className = '',
  disabled = false
}) => {
  const [autocompleteState, setAutocompleteState] = useState<{
    type: 'mention' | 'hashtag' | null;
    query: string;
    startPos: number;
    position: { top: number; left: number };
  } | null>(null);

  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    const cursorPosition = e.target.selectionStart || 0;
    const context = getAutocompleteContext(newValue, cursorPosition);

    if (context && inputRef.current) {
      // Calculate position for dropdown
      const coords = getCaretCoordinates(inputRef.current, cursorPosition);
      const rect = inputRef.current.getBoundingClientRect();

      setAutocompleteState({
        type: context.type,
        query: context.query,
        startPos: context.startPos,
        position: {
          top: rect.top + coords.top + 25,
          left: rect.left + coords.left
        }
      });
    } else {
      setAutocompleteState(null);
    }
  };

  const handleSelect = (selectedValue: string) => {
    if (!autocompleteState || !inputRef.current) return;

    const cursorPosition = inputRef.current.selectionStart || 0;
    const prefix = autocompleteState.type === 'mention' ? '@' : '#';
    const newValue =
      value.slice(0, autocompleteState.startPos) +
      prefix +
      selectedValue +
      ' ' +
      value.slice(cursorPosition);

    onChange(newValue);
    setAutocompleteState(null);

    // Set cursor position after the inserted text
    setTimeout(() => {
      if (inputRef.current) {
        const newCursorPos = autocompleteState.startPos + prefix.length + selectedValue.length + 1;
        inputRef.current.selectionStart = newCursorPos;
        inputRef.current.selectionEnd = newCursorPos;
        inputRef.current.focus();
      }
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    // If autocomplete is open, let it handle arrow keys and enter
    if (autocompleteState && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
      // AutocompleteDropdown will handle these
      return;
    }

    onKeyDown?.(e);
  };

  // Close autocomplete when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setAutocompleteState(null);
    };

    if (autocompleteState) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [autocompleteState]);

  return (
    <div className="position-relative">
      <Form.Control
        ref={inputRef as any}
        as={as}
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={maxLength}
        {...(as === 'textarea' ? { rows } : {})}
        className={className}
        disabled={disabled}
      />
      
      {autocompleteState && autocompleteState.type && (
        <AutocompleteDropdown
          query={autocompleteState.query}
          type={autocompleteState.type}
          onSelect={handleSelect}
          position={autocompleteState.position}
        />
      )}
    </div>
  );
};

// Helper function to get caret coordinates
function getCaretCoordinates(
  element: HTMLTextAreaElement | HTMLInputElement,
  position: number
): { top: number; left: number } {
  const div = document.createElement('div');
  const style = getComputedStyle(element);
  
  // Copy styles
  ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 
   'padding', 'border', 'boxSizing', 'whiteSpace', 'wordWrap'].forEach(prop => {
    (div.style as any)[prop] = (style as any)[prop];
  });

  div.style.position = 'absolute';
  div.style.visibility = 'hidden';
  div.style.whiteSpace = 'pre-wrap';
  div.style.width = `${element.offsetWidth}px`;

  const text = element.value.substring(0, position);
  div.textContent = text;

  const span = document.createElement('span');
  span.textContent = element.value.substring(position) || '.';
  div.appendChild(span);

  document.body.appendChild(div);

  const coordinates = {
    top: span.offsetTop,
    left: span.offsetLeft
  };

  document.body.removeChild(div);

  return coordinates;
}

export default TextInputWithAutocomplete;
