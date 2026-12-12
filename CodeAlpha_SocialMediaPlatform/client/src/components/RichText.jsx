import { Link } from 'react-router-dom';
import { Fragment } from 'react';

const TOKEN_REGEX = /(#[\p{L}\p{N}_]+|@[a-zA-Z0-9_.]+|https?:\/\/[^\s]+)/gu;

export const RichText = ({ text = '', className = '' }) => {
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const token = match[0];

    if (token.startsWith('#')) {
      parts.push(
        <Link
          key={`${match.index}-tag`}
          to={`/explore?tag=${encodeURIComponent(token.slice(1))}`}
          className="font-medium text-brand-600 hover:underline dark:text-brand-300"
        >
          {token}
        </Link>,
      );
    } else if (token.startsWith('@')) {
      parts.push(
        <Link
          key={`${match.index}-mention`}
          to={`/u/${token.slice(1)}`}
          className="font-medium text-brand-600 hover:underline dark:text-brand-300"
        >
          {token}
        </Link>,
      );
    } else {
      parts.push(
        <a
          key={`${match.index}-url`}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand-600 hover:underline dark:text-brand-300"
        >
          {token}
        </a>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));

  return (
    <p className={`whitespace-pre-wrap break-words ${className}`}>
      {parts.map((part, index) => (
        <Fragment key={index}>{part}</Fragment>
      ))}
    </p>
  );
};

export default RichText;
