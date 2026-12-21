import Typography from '@mui/material/Typography';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const components = {
  p: ({ children }) => (
    <Typography component="p" className="assistant-chat-markdown-paragraph">
      {children}
    </Typography>
  ),
  h1: ({ children }) => <h1 className="assistant-chat-markdown-heading">{children}</h1>,
  h2: ({ children }) => <h2 className="assistant-chat-markdown-heading">{children}</h2>,
  h3: ({ children }) => <h3 className="assistant-chat-markdown-heading">{children}</h3>,
  h4: ({ children }) => <h4 className="assistant-chat-markdown-heading">{children}</h4>,
  h5: ({ children }) => <h5 className="assistant-chat-markdown-heading">{children}</h5>,
  h6: ({ children }) => <h6 className="assistant-chat-markdown-heading">{children}</h6>,
  ul: ({ children }) => <ul className="assistant-chat-markdown-list">{children}</ul>,
  ol: ({ children }) => <ol className="assistant-chat-markdown-list">{children}</ol>,
  table: ({ children }) => (
    <div className="assistant-chat-markdown-table-scroll">
      <table className="assistant-chat-markdown-table">{children}</table>
    </div>
  ),
  pre: ({ children }) => <pre className="assistant-chat-markdown-code">{children}</pre>,
  code: ({ children }) => <code className="assistant-chat-markdown-inline-code">{children}</code>,
};

export default function AssistantMarkdown({ content }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  );
}
