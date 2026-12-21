TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "get_transaction_summary",
            "description": "Get a financial summary including total income, total expenses, average income, average expenses, transaction counts, and net balance. Optionally filter by transaction type, category, year, and month.",
            "parameters": {
                "type": "object",
                "properties": {
                    "transaction_type": {
                        "type": "string",
                        "enum": ["income", "expense"],
                        "description": "Filter transactions by type. Omit to include both income and expenses."
                    },
                    "category": {
                        "type": "string",
                        "description": "Transaction category such as food , transport or salary. Omit for all categories."
                    },
                    "year": {
                        "type": "integer",
                        "minimum": 1,
                        "maximum": 9998,
                        "description": "Filter transactions by year. Omit to include all years."
                    },
                    "month": {
                        "type": "integer",
                        "minimum": 1,
                        "maximum": 12,
                        "description": "Filter transactions by month. Requires year. Omit to include all months."
                    }
                },
                "required": [],
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_transactions",
            "description": "Get a list of recorded transactions, including their ID, amount, category, description, type, and date. Optionally filter by transaction type, category, year, and month.",
            "parameters": {
                "type": "object",
                "properties": {
                    "transaction_type": {
                        "type": "string",
                        "enum": ["income", "expense"],
                        "description": "Filter transactions by type. Omit to include both income and expenses."
                    },
                    "category": {
                        "type": "string",
                        "description": "Transaction category such as food , transport or salary. Omit for all categories."
                    },
                    "year": {
                        "type": "integer",
                        "minimum": 1,
                        "maximum": 9998,
                        "description": "Filter transactions by year. Omit to include all years."
                    },
                    "month": {
                        "type": "integer",
                        "minimum": 1,
                        "maximum": 12,
                        "description": "Filter transactions by month. Requires year. Omit to include all months."
                    }
                },
                "required": [],
            }
        }
    }
]