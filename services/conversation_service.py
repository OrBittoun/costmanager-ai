from models import ConversationDB,ChatMessageDB
from sqlalchemy.orm import Session
from repositories.conversation_repository import create_conversation,create_chat_message,get_conversation_messages

def start_conversation(session: Session) -> ConversationDB:
    return create_conversation(session)

def save_chat_message(session: Session,conversation_id: int,role: str,content: str) -> ChatMessageDB :
    return create_chat_message(session,conversation_id,role,content)

def load_chat_history(session: Session,conversation_id: int) -> list[dict]:
    messages=get_conversation_messages(session,conversation_id)
    history=[]
    for message in messages:
        message_dict= {
            "role": message.role,
            "content": message.content
        }
        history.append(message_dict)
    return history
