import os
import hmac
import hashlib
from ipaddress import ip_address

def generate_scope_key(client_ip: str) -> str:
    secret_key = os.environ["IP_HASH_SECRET"]
    normalized_ip = str(ip_address(client_ip))

    hashed_ip = hmac.new(
        key=secret_key.encode(),
        msg=normalized_ip.encode(),
        digestmod=hashlib.sha256
    ).hexdigest()

    return f"ip:{hashed_ip}"