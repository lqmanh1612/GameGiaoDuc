using System;
using System.Collections;
using System.Runtime.InteropServices;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace GameGiaoDuc.Practice
{
    [Serializable]
    public sealed class PracticeOption
    {
        public string id, text;
    }

    [Serializable]
    public sealed class PracticeQuestion
    {
        public string text;
        public PracticeOption[] options;
    }

    [Serializable]
    public sealed class PracticeRunData
    {
        public string classroomId, quizSetId, mode, title;
        public PracticeQuestion[] questions;
    }

    [Serializable]
    internal sealed class PracticeRunId
    {
        public string id;
    }

    [Serializable]
    internal sealed class PracticeToken
    {
        public string csrfToken;
    }

    [Serializable]
    internal sealed class PracticeFeedback
    {
        public string correctOptionId, explanation;
    }

    [Serializable]
    internal sealed class PracticeStart
    {
        public string classroomId, quizSetId, mode, requestId;
    }

    [Serializable]
    internal sealed class PracticeOutcome
    {
        public string outcome;
    }

    [Serializable]
    internal sealed class PracticeAnswer
    {
        public int index;
        public string optionId;
    }

    public sealed class PracticeRunClient
    {
        private readonly string apiRoot;
        private readonly string mode;
        private string runId;
        private string csrf;
        private string replayRequestId;
        public PracticeRunData Data { get; private set; }
        private static PracticeRunClient native;
        private Action nativeReturn;

        public static void UseNative(string endpoint, string id, string mode, Action back)
        {
            native = new PracticeRunClient(new Uri(endpoint), id, mode) { nativeReturn = back };
        }

        public static void ClearNative()
        {
            native = null;
        }

        public static void ReturnNative()
        {
            native?.nativeReturn?.Invoke();
        }

#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")]
        private static extern void PracticeReturnToSet(string url);
#endif

        public void ReturnToSet()
        {
            if (nativeReturn != null)
            {
                nativeReturn();
                return;
            }
            var origin = new Uri(apiRoot).GetLeftPart(UriPartial.Authority);
            var url = origin + "/practice/";
            if (Data != null)
                url += "?classroomId=" + Uri.EscapeDataString(Data.classroomId) +
                    "&quizSetId=" + Uri.EscapeDataString(Data.quizSetId);
#if UNITY_WEBGL && !UNITY_EDITOR
            PracticeReturnToSet(url);
#else
            Application.OpenURL(url);
#endif
        }

        private PracticeRunClient(Uri uri, string id, string mode)
        {
            apiRoot = uri.GetLeftPart(UriPartial.Authority) + "/api/v1";
            runId = id;
            this.mode = mode;
        }

        public static PracticeRunClient FromPage(string mode)
        {
            if (native != null && native.mode == mode)
                return native;
            if (Application.platform != RuntimePlatform.WebGLPlayer ||
                !Uri.TryCreate(Application.absoluteURL, UriKind.Absolute, out var uri))
                return null;
            foreach (var entry in uri.Query.TrimStart('?').Split('&'))
            {
                var kv = entry.Split('=', 2);
                if (kv.Length == 2 && kv[0] == "run")
                    return new PracticeRunClient(uri, Uri.UnescapeDataString(kv[1]), mode);
            }
            return null;
        }

        public IEnumerator Load(Action<bool> done)
        {
            Data = null;
            yield return Request<PracticeRunData>("/practice/runs/" + UnityWebRequest.EscapeURL(runId), null,
                response => Data = response?.mode == mode && response.questions != null ? response : null);
            done(Data != null);
        }

        public IEnumerator Replay(Action<bool> done)
        {
            var previous = Data;
            PracticeRunId created = null;
            replayRequestId ??= Guid.NewGuid().ToString();
            yield return Request<PracticeRunId>("/practice/runs", new PracticeStart
            {
                classroomId = previous.classroomId,
                quizSetId = previous.quizSetId,
                mode = mode,
                requestId = replayRequestId
            }, response => created = response);
            if (created == null || string.IsNullOrEmpty(created.id))
            {
                done(false);
                yield break;
            }
            runId = created.id;
            replayRequestId = null;
            yield return Load(done);
            if (Data == null)
                Data = previous;
        }

        public IEnumerator Finish(bool won)
        {
            bool recorded = false;
            yield return Request<PracticeRunId>("/practice/runs/" + UnityWebRequest.EscapeURL(runId) + "/finish",
                new PracticeOutcome { outcome = won ? "WON" : "LOST" }, response => recorded = response != null);
            if (!recorded)
                Debug.LogWarning("Practice game outcome not confirmed; server-graded answers remain stored.");
        }

        public IEnumerator Grade(int index, int option, Action<int, string> done)
        {
            var options = Data.questions[index].options;
            yield return Request<PracticeFeedback>("/practice/runs/" + UnityWebRequest.EscapeURL(runId) + "/answers",
                new PracticeAnswer { index = index, optionId = options[option].id },
                response => done(response == null
                    ? -1
                    : Array.FindIndex(options, entry => entry.id == response.correctOptionId),
                    response?.explanation));
        }

        private IEnumerator Request<T>(string path, object body, Action<T> done) where T : class
        {
            if (body != null && string.IsNullOrEmpty(csrf))
            {
                using var token = UnityWebRequest.Get(apiRoot + "/auth/csrf");
                token.timeout = 12;
                yield return token.SendWebRequest();
                if (token.result == UnityWebRequest.Result.Success)
                    csrf = JsonUtility.FromJson<PracticeToken>(token.downloadHandler.text)?.csrfToken;
                if (string.IsNullOrEmpty(csrf))
                {
                    done(null);
                    yield break;
                }
            }

            using var request = body == null ? UnityWebRequest.Get(apiRoot + path) :
                new UnityWebRequest(apiRoot + path, UnityWebRequest.kHttpVerbPOST,
                    new DownloadHandlerBuffer(), new UploadHandlerRaw(
                        Encoding.UTF8.GetBytes(JsonUtility.ToJson(body))));
            request.timeout = 12;
            if (body != null)
            {
                request.SetRequestHeader("Content-Type", "application/json");
                request.SetRequestHeader("X-CSRF-Token", csrf);
            }
            yield return request.SendWebRequest();
            if (request.responseCode == 401 || request.responseCode == 403)
                csrf = null;
            done(
                request.result == UnityWebRequest.Result.Success
                    ? JsonUtility.FromJson<T>(request.downloadHandler.text)
                    : null);
        }
    }
}
