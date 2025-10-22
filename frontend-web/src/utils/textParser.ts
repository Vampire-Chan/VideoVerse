/**
 * Text Parser Utility for @mentions and #hashtags
 * Supports autocomplete and parsing for display
 */

export interface ParsedSegment {
  type: 'text' | 'mention' | 'hashtag';
  content: string;
  raw: string;
}

/**
 * Parse text to extract mentions (@username) and hashtags (#tag)
 */
export const parseText = (text: string): ParsedSegment[] => {
  const segments: ParsedSegment[] = [];
  const regex = /(@[\w]+|#[\w]+|[^@#]+)/g;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const segment = match[0];
    if (segment.startsWith('@')) {
      segments.push({
        type: 'mention',
        content: segment.slice(1), // Remove @
        raw: segment
      });
    } else if (segment.startsWith('#')) {
      segments.push({
        type: 'hashtag',
        content: segment.slice(1), // Remove #
        raw: segment
      });
    } else if (segment.trim()) {
      segments.push({
        type: 'text',
        content: segment,
        raw: segment
      });
    }
  }

  return segments;
};

/**
 * Extract all mentions from text
 */
export const extractMentions = (text: string): string[] => {
  const mentionRegex = /@([\w]+)/g;
  const mentions: string[] = [];
  let match;

  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push(match[1]); // Get username without @
  }

  return mentions;
};

/**
 * Extract all hashtags from text
 */
export const extractHashtags = (text: string): string[] => {
  const hashtagRegex = /#([\w]+)/g;
  const hashtags: string[] = [];
  let match;

  while ((match = hashtagRegex.exec(text)) !== null) {
    hashtags.push(match[1]); // Get tag without #
  }

  return hashtags;
};

/**
 * Find autocomplete suggestions based on cursor position
 * Returns { type: 'mention' | 'hashtag' | null, query: string, startPos: number }
 */
export const getAutocompleteContext = (
  text: string,
  cursorPosition: number
): { type: 'mention' | 'hashtag' | null; query: string; startPos: number } | null => {
  // Look backwards from cursor to find @ or #
  let startPos = cursorPosition - 1;
  
  // Find the start of the current word
  while (startPos >= 0 && /[\w]/.test(text[startPos])) {
    startPos--;
  }

  // Check if we found @ or #
  if (startPos >= 0 && (text[startPos] === '@' || text[startPos] === '#')) {
    const type = text[startPos] === '@' ? 'mention' : 'hashtag';
    const query = text.slice(startPos + 1, cursorPosition);
    
    // Only return if query is not followed by more word characters
    if (cursorPosition >= text.length || !/[\w]/.test(text[cursorPosition])) {
      return { type, query, startPos };
    }
  }

  return null;
};

/**
 * Convert parsed text to Markdown for display
 */
export const toMarkdown = (segments: ParsedSegment[]): string => {
  return segments.map(segment => {
    switch (segment.type) {
      case 'mention':
        return `[@${segment.content}](/profile/${segment.content})`;
      case 'hashtag':
        return `[#${segment.content}](/search?tag=${encodeURIComponent(segment.content)})`;
      default:
        return segment.content;
    }
  }).join('');
};

/**
 * Highlight mentions and hashtags in plain text (for input fields)
 */
export const highlightText = (text: string): string => {
  return text
    .replace(/@([\w]+)/g, '<span class="mention">@$1</span>')
    .replace(/#([\w]+)/g, '<span class="hashtag">#$1</span>');
};

/**
 * Validate username for mentions
 */
export const isValidUsername = (username: string): boolean => {
  return /^[\w]{3,30}$/.test(username);
};

/**
 * Validate hashtag
 */
export const isValidHashtag = (tag: string): boolean => {
  return /^[\w]{2,50}$/.test(tag);
};
