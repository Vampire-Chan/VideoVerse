import React, { useState, useEffect, useRef } from 'react';
import { ListGroup } from 'react-bootstrap';
import api from '../services/api';
import './AutocompleteDropdown.css';

interface Suggestion {
  id: string;
  value: string;
  type: 'mention' | 'hashtag';
  avatar?: string;
  count?: number;
}

interface AutocompleteDropdownProps {
  query: string;
  type: 'mention' | 'hashtag';
  onSelect: (value: string) => void;
  position: { top: number; left: number };
}

const AutocompleteDropdown: React.FC<AutocompleteDropdownProps> = ({
  query,
  type,
  onSelect,
  position
}) => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!query) {
        setSuggestions([]);
        return;
      }

      try {
        if (type === 'mention') {
          // Fetch matching users
          const response = await api.get(`/users/search?q=${encodeURIComponent(query)}&limit=5`);
          setSuggestions(response.data.map((user: any) => ({
            id: user.id,
            value: user.username,
            type: 'mention',
            avatar: user.avatar_url
          })));
        } else if (type === 'hashtag') {
          // Fetch trending/matching hashtags
          const response = await api.get(`/hashtags/search?q=${encodeURIComponent(query)}&limit=5`);
          setSuggestions(response.data.map((tag: any) => ({
            id: tag.id,
            value: tag.name,
            type: 'hashtag',
            count: tag.count
          })));
        }
      } catch (error) {
        console.error('Error fetching suggestions:', error);
        setSuggestions([]);
      }
    };

    const debounceTimer = setTimeout(fetchSuggestions, 150);
    return () => clearTimeout(debounceTimer);
  }, [query, type]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [suggestions]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (suggestions.length === 0) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => (prev + 1) % suggestions.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
          break;
        case 'Enter':
        case 'Tab':
          e.preventDefault();
          if (suggestions[selectedIndex]) {
            onSelect(suggestions[selectedIndex].value);
          }
          break;
        case 'Escape':
          setSuggestions([]);
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [suggestions, selectedIndex, onSelect]);

  if (suggestions.length === 0) return null;

  return (
    <div
      ref={dropdownRef}
      className="autocomplete-dropdown"
      style={{
        position: 'fixed',
        top: `${position.top}px`,
        left: `${position.left}px`,
        zIndex: 9999
      }}
    >
      <ListGroup>
        {suggestions.map((suggestion, index) => (
          <ListGroup.Item
            key={suggestion.id}
            active={index === selectedIndex}
            onClick={() => onSelect(suggestion.value)}
            className="autocomplete-item"
          >
            {type === 'mention' ? (
              <div className="d-flex align-items-center gap-2">
                <img
                  src={suggestion.avatar || '/default-avatar.png'}
                  alt={suggestion.value}
                  className="autocomplete-avatar"
                />
                <span>@{suggestion.value}</span>
              </div>
            ) : (
              <div className="d-flex align-items-center justify-content-between">
                <span>#{suggestion.value}</span>
                {suggestion.count && (
                  <span className="badge bg-secondary">{suggestion.count}</span>
                )}
              </div>
            )}
          </ListGroup.Item>
        ))}
      </ListGroup>
    </div>
  );
};

export default AutocompleteDropdown;
