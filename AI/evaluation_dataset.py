evaluation_cases = [
    {
        "question": "כמה כסף הוצאתי על אוכל?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {
            "transaction_type": "expense",
            "category": "food"
        }
    },

    {
        "question": "תציג לי את כל ההוצאות שלי",
        "expected_tool": "get_transactions",
        "expected_arguments": {
            "transaction_type": "expense"
        }
    },

    {
        "question": "כמה כסף הוצאתי בסך הכל?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {
            "transaction_type": "expense"
        }
    },

    {
        "question": "שלום, מי אתה ומה אתה יודע לעשות?",
        "expected_tool": None,
        "expected_arguments": {}
    },

    {
        "question": "מה ממוצע ההוצאות שלי על אוכל?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {
            "transaction_type": "expense",
            "category": "food"
        }
    },

    {
        "question": "כמה כסף הכנסתי בדצמבר 2026?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {
            "transaction_type": "income",
            "year": 2026,
            "month": 12
        }
    },

    {
        "question": "מה הייתה היתרה שלי בנובמבר 2026?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {
            "year": 2026,
            "month": 11
        }
    },

    {
        "question": "הצג לי את כל ההכנסות שלי בדצמבר 2026 כולל סכום, קטגוריה ותאריך",
        "expected_tool": "get_transactions",
        "expected_arguments": {
            "transaction_type": "income",
            "year": 2026,
            "month": 12
        }
    },

    {
        "question": "כמה כסף הוצאתי על מזון בדצמבר 2026?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {
            "transaction_type": "expense",
            "category": "food",
            "year": 2026,
            "month": 12
        }
    },

    {
        "question": "מה סך ההכנסות, ההוצאות והיתרה שלי בכל התקופות?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {}
    },

    {
        "question": "מה היתרה שלי בכל שנת 2026?",
        "expected_tool": "get_transaction_summary",
        "expected_arguments": {
            "year": 2026
        }
    }
]


    
    