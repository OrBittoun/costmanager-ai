from models import TransactionType

def validate_transaction_args(params): 

    # Validate params is dictyonary
    if not isinstance(params, dict):
        raise ValueError("Tool arguments must be an object")
                    
    #the function only accepts category - if the group is not empty its an error
    if set(params) - {"category","transaction_type","year","month"}:
        raise ValueError("Unexpected tool arguments")
    
    category = params.get("category")
    transaction_type=params.get("transaction_type")
    year=params.get("year")
    month=params.get("month")

    #validate category is None or string
    if category is not None and not isinstance(category, str):
        raise ValueError("Category must be a string")
                    
    #strip() delets spaces in strings
    if category is not None and category.strip()=="":
        raise ValueError("Category can't be empty")

    if transaction_type is not None:
        try:
            transaction_type=TransactionType(transaction_type)
        except ValueError:
            raise ValueError("Invalid transaction type")
        
    if year is not None:
        if type(year) is not int:
            raise ValueError("Year must be an integer")
        if year < 1 or year > 9998:
            raise ValueError("Year must be between 1 and 9998")

    
    if month is not None:
        if type(month) is not int:
            raise ValueError("Month must be an integer")
        if month < 1 or month > 12:
            raise ValueError("Month must be between 1 and 12")

    if month is not None and year is None: 
        raise ValueError("year is required when month is provided")

    
    return {
    "transaction_type": transaction_type,
    "category": category,
    "year": year,
    "month": month
}
                    