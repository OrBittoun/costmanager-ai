import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import AddCommentRoundedIcon from '@mui/icons-material/AddCommentRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useColorScheme, useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { fetchApi } from '../../src/api';
import { useI18n } from '../../src/i18n';
import AssistantAvatar from './AssistantAvatar';
import './AssistantChat.css';

let nextMessageId = 0;
const AssistantMarkdown = lazy(() => import('./AssistantMarkdown'));

function createMessageId() {
  nextMessageId += 1;
  return `assistant-message-${nextMessageId}`;
}

function createWelcomeMessage() {
  return {
    id: 'assistant-welcome',
    role: 'assistant',
    contentKey: 'assistant.welcome',
  };
}

function getTextDirection(text) {
  return /[\u0590-\u05FF\uFB1D-\uFB4F]/.test(text) ? 'rtl' : 'ltr';
}

function getFriendlyError(error) {
  const message = error instanceof Error ? error.message.toLowerCase() : '';

  if (message.includes('conversation not found')) {
    return {
      messageKey: 'assistant.conversationMissing',
      canStartNewChat: true,
    };
  }
  if (message.includes('429') || message.includes('rate limit')) {
    return { messageKey: 'assistant.tooManyRequests' };
  }
  if (
    message.includes('504')
    || message.includes('timeout')
    || message.includes('timed out')
  ) {
    return { messageKey: 'assistant.timedOut' };
  }
  if (
    message.includes('503')
    || message.includes('service unavailable')
    || message.includes('service is unavailable')
  ) {
    return { messageKey: 'assistant.unavailable' };
  }
  if (
    message.includes('502')
    || message.includes('provider error')
    || message.includes('empty response')
    || message.includes('invalid response')
  ) {
    return { messageKey: 'assistant.invalidResponse' };
  }
  if (error instanceof TypeError || message.includes('failed to fetch') || message.includes('network')) {
    return { messageKey: 'assistant.networkError' };
  }

  return { messageKey: 'assistant.genericError' };
}

function validateChatResponse(response) {
  if (
    !response
    || typeof response.answer !== 'string'
    || !response.answer.trim()
    || !Number.isInteger(response.conversation_id)
    || response.conversation_id < 1
  ) {
    throw new Error('invalid response');
  }

  return response;
}

class AssistantMarkdownBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Unable to load the assistant response formatter.', error);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export default function AssistantChat() {
  const { t } = useI18n();
  const theme = useTheme();
  const { mode, systemMode } = useColorScheme();
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => [createWelcomeMessage()]);
  const [conversationId, setConversationId] = useState(null);
  const [draft, setDraft] = useState('');
  const [pendingMessageId, setPendingMessageId] = useState(null);
  const pendingRequest = useRef(false);
  const launcherRef = useRef(null);
  const composerRef = useRef(null);
  const transcriptRef = useRef(null);
  const wasOpen = useRef(false);
  const colorMode = mode === 'system'
    ? (systemMode || theme.palette.mode)
    : (mode || theme.palette.mode);

  useEffect(() => {
    if (isOpen) {
      composerRef.current?.focus();
      wasOpen.current = true;
    } else if (wasOpen.current) {
      launcherRef.current?.focus();
      wasOpen.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      const target = event.target;
      const isInsideMenu = target instanceof Element && target.closest('[role="menu"]');
      if (event.key === 'Escape' && !isInsideMenu) {
        setIsOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      transcriptRef.current?.scrollTo({
        top: transcriptRef.current.scrollHeight,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [isOpen, messages, pendingMessageId, prefersReducedMotion]);

  async function sendMessage(content, existingMessageId = null) {
    if (!content.trim() || pendingRequest.current) {
      return;
    }

    const messageId = existingMessageId || createMessageId();
    pendingRequest.current = true;
    setPendingMessageId(messageId);

    if (existingMessageId) {
      setMessages((current) => current
        .filter((message) => !(message.role === 'error' && message.retryFor === messageId))
        .map((message) => (
          message.id === messageId ? { ...message, delivery: 'pending' } : message
        )));
    } else {
      setMessages((current) => [
        ...current,
        { id: messageId, role: 'user', content, delivery: 'pending' },
      ]);
    }

    try {
      const request = { message: content };
      if (conversationId !== null) {
        request.conversation_id = conversationId;
      }

      const response = validateChatResponse(
        await fetchApi('/ai/chat', { method: 'POST', body: request }),
      );
      setConversationId(response.conversation_id);
      setMessages((current) => [
        ...current.map((message) => (
          message.id === messageId ? { ...message, delivery: 'sent' } : message
        )),
        {
          id: createMessageId(),
          role: 'assistant',
          content: response.answer,
        },
      ]);
    } catch (error) {
      const friendlyError = getFriendlyError(error);
      setMessages((current) => [
        ...current.map((message) => (
          message.id === messageId ? { ...message, delivery: 'failed' } : message
        )),
        {
          id: createMessageId(),
          role: 'error',
          contentKey: friendlyError.messageKey,
          retryFor: messageId,
          canStartNewChat: Boolean(friendlyError.canStartNewChat),
        },
      ]);
    } finally {
      pendingRequest.current = false;
      setPendingMessageId(null);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const message = draft;
    if (!message.trim() || pendingRequest.current) {
      return;
    }
    setDraft('');
    void sendMessage(message);
  }

  function handleComposerKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.target.form?.requestSubmit();
    }
  }

  function startNewChat() {
    if (pendingRequest.current) {
      return;
    }
    setMessages([createWelcomeMessage()]);
    setConversationId(null);
    setDraft('');
    composerRef.current?.focus();
  }

  const isPending = pendingMessageId !== null;

  return (
    <div
      className="assistant-chat-widget"
      data-mode={colorMode}
      data-processing={isPending}
    >
      <Paper
        id="ai-assistant-chat-panel"
        component="section"
        elevation={0}
        role="dialog"
        aria-modal="false"
        aria-labelledby="ai-assistant-chat-title"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`assistant-chat-panel${isOpen ? ' assistant-chat-panel--open' : ''}`}
      >
        <header className="assistant-chat-header">
          <AssistantAvatar size="medium" />
          <div className="assistant-chat-heading">
            <Typography id="ai-assistant-chat-title" component="h2" className="assistant-chat-title">
              {t('assistant.title')}
            </Typography>
            <Typography component="p" className="assistant-chat-subtitle">
              {t('assistant.subtitle')}
            </Typography>
          </div>
          <div className="assistant-chat-header-actions">
            <Tooltip title={t('assistant.newChat')}>
              <span>
                <IconButton
                  aria-label={t('assistant.newChatButton')}
                  className="assistant-chat-header-button"
                  disabled={isPending}
                  onClick={startNewChat}
                  size="small"
                >
                  <AddCommentRoundedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={t('assistant.closeChat')}>
              <IconButton
                aria-label={t('assistant.closeChat')}
                className="assistant-chat-header-button"
                onClick={() => setIsOpen(false)}
                size="small"
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
        </header>

        <div
          ref={transcriptRef}
          className="assistant-chat-transcript"
          role="log"
          aria-label={t('assistant.conversation')}
          aria-live="polite"
          aria-relevant="additions text"
        >
          {messages.map((message) => {
            const content = message.contentKey ? t(message.contentKey) : message.content;
            return (
              <div
                key={message.id}
                className={`assistant-chat-message assistant-chat-message--${message.role}`}
                data-delivery={message.delivery}
              >
                {message.role !== 'user' && <AssistantAvatar size="small" />}
                <div className="assistant-chat-message-content">
                  <div
                    className="assistant-chat-bubble"
                    dir={getTextDirection(content)}
                    role={message.role === 'error' ? 'alert' : undefined}
                  >
                    {message.role === 'assistant' && !message.contentKey ? (
                      <AssistantMarkdownBoundary
                        fallback={(
                          <Typography component="div" className="assistant-chat-message-text">
                            {content}
                          </Typography>
                        )}
                      >
                        <Suspense
                          fallback={(
                            <Typography component="div" className="assistant-chat-message-text">
                              {content}
                            </Typography>
                          )}
                        >
                          <AssistantMarkdown content={content} />
                        </Suspense>
                      </AssistantMarkdownBoundary>
                    ) : (
                      <Typography component="div" className="assistant-chat-message-text">
                        {content}
                      </Typography>
                    )}
                    {message.role === 'error' && (
                      <div className="assistant-chat-error-actions">
                        <button
                          type="button"
                          className="assistant-chat-text-button"
                          onClick={() => {
                            const failedMessage = messages.find(
                              (item) => item.id === message.retryFor && item.role === 'user',
                            );
                            if (failedMessage) {
                              void sendMessage(failedMessage.content, failedMessage.id);
                            }
                          }}
                        >
                          <ReplayRoundedIcon fontSize="small" />
                          {t('assistant.retry')}
                        </button>
                        {message.canStartNewChat && (
                          <button
                            type="button"
                            className="assistant-chat-text-button"
                            onClick={startNewChat}
                          >
                            {t('assistant.newChat')}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {message.role === 'user' && message.delivery === 'failed' && (
                    <Typography component="span" className="assistant-chat-delivery-status">
                      {t('assistant.notSent')}
                    </Typography>
                  )}
                </div>
              </div>
            );
          })}
          {isPending && (
            <div className="assistant-chat-message assistant-chat-message--assistant">
              <AssistantAvatar size="small" />
              <div className="assistant-chat-typing" role="status" aria-label={t('assistant.thinking')}>
                <span className="assistant-chat-typing-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>{t('assistant.thinking')}</span>
              </div>
            </div>
          )}
        </div>

        <footer className="assistant-chat-footer">
          <form className="assistant-chat-composer" onSubmit={handleSubmit}>
            <TextField
              inputRef={composerRef}
              className="assistant-chat-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder={t('assistant.placeholder')}
              multiline
              maxRows={4}
              fullWidth
              disabled={isPending}
              slotProps={{
                htmlInput: {
                  'aria-label': t('assistant.placeholder'),
                },
              }}
            />
            <Tooltip title={t('assistant.send')}>
              <span>
                <IconButton
                  type="submit"
                  aria-label={t('assistant.send')}
                  className="assistant-chat-send-button"
                  disabled={!draft.trim() || isPending}
                >
                  <SendRoundedIcon />
                </IconButton>
              </span>
            </Tooltip>
          </form>
          <Typography component="p" className="assistant-chat-disclaimer">
            {t('assistant.disclaimer')}
          </Typography>
        </footer>
      </Paper>

      <Tooltip title={t('assistant.title')} placement="left">
        <IconButton
          ref={launcherRef}
          aria-label={t('assistant.title')}
          aria-controls="ai-assistant-chat-panel"
          aria-expanded={isOpen}
          className="assistant-chat-launcher"
          onClick={() => setIsOpen((open) => !open)}
        >
          <AssistantAvatar size="large" />
        </IconButton>
      </Tooltip>
    </div>
  );
}
