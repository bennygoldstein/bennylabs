STEP CACHE    /    MINIMAX H3    /    COMPUTATION NOTES

Run python3 h3/code/verify.py from the folder containing index.html.
This offline check uses Python 3's standard library. It recomputes the
percentage savings, checks the call records and compares the 120 frame
distances. It does not load a model, rent hardware or generate video.

The data folder includes the original time and energy measurements,
selected Wan results, the step indices and native source hashes. IR is
the original full H3 clip. Y reused identical encoded inputs. L and M
add Step Cache. N shortens the sampling grid without caching updates.
The LPIPS reference is IR. The decoded pictures of IR and Y match.
See the JSON file for exact inputs by hash, seed, model revision, tensor
shapes, software versions, output format and the IR/Y native comparison.

The four MP4s combine the original clip pairs in sync at 24 fps.
They are silent presentation copies at 1344 x 576 per film, with labels.
The original isolated clips, source art, guide, prompt and weights are
not part of this public package. Their hashes identify the measured
sources. Recomputing LPIPS from the display copies would introduce a
different resolution and another encode. The included measurement files
let a reader audit the arithmetic without the original inputs.

CODE
h3cache.py contains the residual hook used with pipe.transformer_ref.
With the model already loaded, set cache = H3StepCache(pipe.transformer_ref,
every=2, calls=49) for L or every=3 for M. Call cache.reset() before each
generation, cache.report() after it and cache.remove() in a finally block.
The hook expects the H3 block layout of the listed Diffusers version.
Do not share one hook across simultaneous jobs or different models.

conditioning.py keeps Qwen and VAE results for matching inputs in one
model session. monitor.py records GPU timing and NVML energy. exact.py and
score.py are analysis helpers for the source renders. They expect original
MP4s named IR, Y, L, M and N in h3/media. The score helper uses the original
comparison method with a smaller command-line wrapper. Both require
FFmpeg and NumPy. The scoring helper also requires PyTorch and lpips.
Only verify.py is a standalone audit of the files included here.

Original method, code and Wan data
https://bennylabs.org/step-cache/paper/
https://bennylabs.org/step-cache/paper/step_cache.py
https://bennylabs.org/step-cache/paper/results.json
