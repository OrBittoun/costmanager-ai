def evaluate_tool_selection(expected_tool, actual_tool) ->bool :
    return expected_tool == actual_tool

def evaluate_arguments(expected_arguments, actual_arguments)->bool :

    normalized_expected = {}
    normalized_actual = {}

    for key, value in expected_arguments.items():
        if value is not None:
            normalized_expected[key] = value

    for key, value in actual_arguments.items():
        if value is not None:
            normalized_actual[key] = value

    return normalized_expected == normalized_actual


def calculate_accuracy(results: list[bool]) -> float:
    successful = sum(results)
    total = len(results)

    if total == 0:
        return 0.0

    accuracy = (successful / total) * 100
    return accuracy

