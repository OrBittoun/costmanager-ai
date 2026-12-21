from models import ConversationDB, ChatMessageDB
from sqlalchemy.orm import Session
from sqlalchemy import select

def create_conversation(session: Session) -> ConversationDB:

    new_conversation = ConversationDB()
    session.add(new_conversation)
    session.commit()
    session.refresh(new_conversation)
    return new_conversation

def create_chat_message(session:Session,conversation_id:int,role:str,content:str)->ChatMessageDB:
    new_message= ChatMessageDB(
        conversation_id=conversation_id,
        role=role,
        content=content
    )
    session.add(new_message)
    return new_message

def get_conversation_messages(session: Session,conversation_id: int) -> list[ChatMessageDB]: 
    statement = select(ChatMessageDB).where(ChatMessageDB.conversation_id == conversation_id).order_by(ChatMessageDB.id)
    messages= session.scalars(statement).all()
    return messages

def get_conversation_by_id(session: Session,conversation_id: int) -> ConversationDB | None:
    statement=select (ConversationDB).where(ConversationDB.id==conversation_id)
    conversation=session.scalar(statement)
    return conversation


