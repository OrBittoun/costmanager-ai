import PropTypes from 'prop-types';

export default function AssistantAvatar({ size = 'medium' }) {
  return (
    <span className={`assistant-robot-avatar assistant-robot-avatar--${size}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <path d="M32 6v7" className="assistant-robot-antenna" />
        <circle cx="32" cy="5" r="3" className="assistant-robot-antenna-light" />
        <rect x="7" y="24" width="7" height="18" rx="3.5" className="assistant-robot-ear" />
        <rect x="50" y="24" width="7" height="18" rx="3.5" className="assistant-robot-ear" />
        <rect x="12" y="15" width="40" height="39" rx="14" className="assistant-robot-face" />
        <path d="M21 32a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm22 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" className="assistant-robot-eye" />
        <path d="M25 47c2 2 4.3 3 7 3s5-1 7-3" className="assistant-robot-mouth" />
      </svg>
    </span>
  );
}

AssistantAvatar.propTypes = {
  size: PropTypes.oneOf(['small', 'medium', 'large']),
};
