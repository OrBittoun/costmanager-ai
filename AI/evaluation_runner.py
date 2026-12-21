
from AI.evaluation_dataset import evaluation_cases
from AI.evaluation_metrics import evaluate_tool_selection, evaluate_arguments, calculate_accuracy
from AI.ai_service import ask_ai


def run_evaluation():

    tool_results = []
    arguments_results = []
    error_count = 0


    for case in evaluation_cases:

        question = case["question"]
        trace = {}
        print("\nQuestion:", question)

        try:
            answer = ask_ai(question, None, trace, False)
        except Exception as error:
            error_count+=1 
            tool_results.append(False)
            arguments_results.append(False)
            print ("Error:" ,type(error).__name__, str(error))
            continue


        tool_calls = trace["tool_calls"]
        print("Number of tool calls:", len(tool_calls))
        print("Actual tool calls:", tool_calls)

        # Extract the actual tool and arguments
        if len(tool_calls) == 0:
            actual_tool = None
            actual_arguments = {}

        elif len(tool_calls) == 1:
            actual_tool = tool_calls[0]["name"]
            actual_arguments = tool_calls[0]["arguments"]

        else:
            actual_tool = None
            actual_arguments = {}

        
        expected_tool = case["expected_tool"]

        if len(tool_calls) > 1:
            tool_correct = False
        else:
            tool_correct = evaluate_tool_selection(expected_tool, actual_tool)

        tool_results.append(tool_correct)

        # Evaluate arguments
        expected_arguments = case["expected_arguments"]

        if tool_correct:
            arguments_correct = evaluate_arguments(expected_arguments, actual_arguments)
        else:
            arguments_correct = False

        arguments_results.append(arguments_correct)

        # Print evaluation results
        print(question)
        print(tool_correct)
        print(actual_tool)
        print(actual_arguments)
        print(arguments_correct)
        print("AI Answer:", answer)

    tool_accuracy = calculate_accuracy(tool_results)
    arguments_accuracy = calculate_accuracy(arguments_results)

    total_cases = len(evaluation_cases)

    if total_cases > 0:
        error_rate = (error_count / total_cases) * 100
    else:
        error_rate = 0.0

    print("\n===== AI Evaluation Report =====")
    print(f"Total cases: {len(evaluation_cases)}")
    print(f"Tool Selection Accuracy: {tool_accuracy:.2f}%")
    print(f"Arguments Accuracy: {arguments_accuracy:.2f}%")
    print(f"Failed requests: {error_count}")
    print(f"Error Rate: {error_rate:.2f}%")

if __name__ == "__main__":
    run_evaluation()
