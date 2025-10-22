import React, { useEffect, useState } from 'react';
import './ContextMenu.css';

interface MenuItem {
  label: string;
  icon?: string;
  action: () => void;
  divider?: boolean;
}

interface ContextMenuProps {
  menuItems?: MenuItem[];
}

const ContextMenu: React.FC<ContextMenuProps> = ({ menuItems }) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);

  const defaultMenuItems: MenuItem[] = [
    {
      label: 'Refresh Page',
      icon: 'bi-arrow-clockwise',
      action: () => window.location.reload(),
    },
    {
      label: 'Go Back',
      icon: 'bi-arrow-left',
      action: () => window.history.back(),
    },
    { label: '', divider: true, action: () => {} },
    {
      label: 'Copy Page URL',
      icon: 'bi-link-45deg',
      action: () => navigator.clipboard.writeText(window.location.href),
    },
    {
      label: 'Share Page',
      icon: 'bi-share',
      action: () => {
        if (navigator.share) {
          navigator.share({
            title: document.title,
            url: window.location.href,
          });
        }
      },
    },
  ];

  const items = menuItems || defaultMenuItems;

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      setTargetElement(e.target as HTMLElement);
      
      // Adjust position if menu would go off screen
      const menuWidth = 250;
      const menuHeight = items.length * 40;
      let x = e.clientX;
      let y = e.clientY;

      if (x + menuWidth > window.innerWidth) {
        x = window.innerWidth - menuWidth - 10;
      }

      if (y + menuHeight > window.innerHeight) {
        y = window.innerHeight - menuHeight - 10;
      }

      setPosition({ x, y });
      setVisible(true);
    };

    const handleClick = () => setVisible(false);
    const handleScroll = () => setVisible(false);

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('click', handleClick);
    document.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('scroll', handleScroll, true);
    };
  }, [items.length]);

  const handleItemClick = (item: MenuItem) => {
    item.action();
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className="custom-context-menu"
      style={{
        left: position.x,
        top: position.y,
      }}
    >
      {items.map((item, index) => (
        item.divider ? (
          <div key={index} className="context-menu-divider" />
        ) : (
          <div
            key={index}
            className="context-menu-item"
            onClick={() => handleItemClick(item)}
          >
            {item.icon && <i className={`bi ${item.icon}`}></i>}
            <span>{item.label}</span>
          </div>
        )
      ))}
    </div>
  );
};

export default ContextMenu;
