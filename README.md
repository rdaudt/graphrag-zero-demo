# Graph RAG live demo

1. `pip install -r requirements.txt`
2. Terminal: `python viewer.py` (leave it running).
3. VS Code: Ctrl+Shift+P, "Simple Browser: Show", enter http://127.0.0.1:8765, drag the tab to the right half.
   (Or open that URL in a normal browser on a second screen.)
4. Open this folder, set a breakpoint on `viz("reset")`, press F5.
5. F10 (step over) through the code. Each `viz(...)` line updates the picture.

To skip ahead, set a breakpoint on the `context = retrieve_graph_zero(...)` line and press F5;
then F11 into the function. Run the script once beforehand so the model is already downloaded.
