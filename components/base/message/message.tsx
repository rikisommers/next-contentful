import React from 'react';
/** Message types. */
export enum ToastType {
  DEFAULT = 'default',
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}
export { ToastType as MessageType };

/**
 * Message Component Props
 */
export interface MessageProps {
  type?: ToastType;
  content: string;
  title?: string;
  dismissible?: boolean;
  onClose?: () => void;
  className?: string;
}

/**
 * Message Component
 * Static message display (non-dismissing) for inline notifications
 * @component
 * @category notifications
 * @param {Object} props - Component props
 * @param {ToastType} props.type - Message type (default, success, error, warning, info)
 * @param {string} props.content - Message content to display
 * @param {string} props.title - Optional title
 * @param {boolean} props.dismissible - Show close button
 * @param {Function} props.onClose - Close handler function
 * @param {string} props.className - Additional CSS classes
 * @example
 * // Info message (default - type is optional)
 * <Message content="Please review the information below" />
 *
 * @example
 * // Warning message with title
 * import Message, { MessageType } from './message';
 *
 * <Message
 *   type={MessageType.WARNING}
 *   title="Important Notice"
 *   content="Your session will expire soon"
 * />
 *
 * @example
 * // Error message with dismiss
 * <Message
 *   type={MessageType.ERROR}
 *   title="Error"
 *   content="Unable to save changes"
 *   dismissible={true}
 *   onClose={() => console.log('closed')}
 * />
 */
const Message = ({
  type = ToastType.DEFAULT,
  content,
  title = '',
  dismissible = false,
  onClose,
  className = ''
}: MessageProps) => {

  const getColorClasses = (): string => {
    switch (type) {
      case ToastType.SUCCESS:
        return 'bg-green-50 text-green-800';
      case ToastType.ERROR:
        return 'bg-red-50 text-red-800';
      case ToastType.WARNING:
        return 'bg-yellow-50 text-yellow-800';
      case ToastType.INFO:
      case ToastType.DEFAULT:
      default:
        return 'bg-[var(--body-background-color)]/50 text-[var(--text-inv)]';
    }
  };


  return (
    <div
      className={`flex gap-1 items-start p-2 rounded-lg backdrop-blur-md max-w-[300px] ${getColorClasses()} ${className}`}
      role="alert"
    >
      {/* <div className={`flex-shrink-0 ${getIconColorClass()}`}>
        {getIcon()}
      </div> */}
      <div className="flex-1 text-xs text-[var(--subtext-color)]">
        
        {title}
        <div className="">
        {content}
        </div>
      </div>

      {dismissible && onClose && (
        <button
          type="button"
          className="inline-flex flex-shrink-0 ml-3 text-gray-400 rounded-lg hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          onClick={onClose}
          aria-label="Close message"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default Message;
