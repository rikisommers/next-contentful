import React from 'react';

/**
 * Modal dialog for saving theme with a custom name
 * @component
 * @category base
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether the modal is visible
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSubmit - Callback with theme name string on save
 *
 * @example
 * <ThemeModal
 *   isOpen={showSaveDialog}
 *   onClose={() => setShowSaveDialog(false)}
 *   onSubmit={(name) => saveTheme(name)}
 * />
 */
interface ThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (themeName: string) => void;
}

const ThemeModal = ({ isOpen, onClose, onSubmit }: ThemeModalProps) => {
  const [themeName, setThemeName] = React.useState('');

  const handleSubmit = () => {
    onSubmit(themeName);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSubmit();
    if (e.key === 'Escape') onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
    >
      <div className="modal-content">
        <h2 id="theme-modal-title">Enter Theme Details</h2>
        <label htmlFor="theme-name-input">
          Theme Name:
          <input
            id="theme-name-input"
            type="text"
            value={themeName}
            onChange={(e) => setThemeName(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            aria-required="true"
          />
        </label>

        <button onClick={handleSubmit} aria-label="Save theme">
          Save
        </button>
        <button onClick={onClose} aria-label="Cancel and close">
          Cancel
        </button>
      </div>
    </div>
  );
};

export default ThemeModal;
