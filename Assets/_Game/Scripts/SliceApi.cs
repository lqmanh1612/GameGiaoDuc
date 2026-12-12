using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace GameGiaoDuc.Slice
{
    public sealed class SliceApi
    {
        public string BaseUrl;
        public string Csrf;
        private UnityWebRequest active;

        public void Cancel()
        {
            if (active != null)
                active.Abort();
        }

        public IEnumerator Send<T>(string path, string body, Action<T> success, Action<string> failure)
        {
            using (var request = new UnityWebRequest(BaseUrl.TrimEnd('/') + path, body == null ? "GET" : "POST"))
            {
                active = request;
                request.downloadHandler = new DownloadHandlerBuffer();
                request.timeout = 20;
                if (body != null)
                {
                    request.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                    request.SetRequestHeader("Content-Type", "application/json");
                    request.SetRequestHeader("X-CSRF-Token", Csrf ?? "");
                }
                yield return request.SendWebRequest();
                active = null;
                if (request.result != UnityWebRequest.Result.Success)
                {
                    var message = "Không kết nối được API. Kiểm tra địa chỉ và thử lại.";
                    try
                    {
                        var error = JsonUtility.FromJson<ErrorEnvelope>(request.downloadHandler.text);
                        if (error?.error != null)
                            message = error.error.code;
                    }
                    catch (ArgumentException) { }
                    failure(message);
                    yield break;
                }
                T value;
                try
                {
                    value = JsonUtility.FromJson<T>(request.downloadHandler.text);
                }
                catch (ArgumentException)
                {
                    failure("Phản hồi API không hợp lệ.");
                    yield break;
                }
                success(value);
            }
        }
    }

    [Serializable]
    public class ErrorEnvelope
    {
        public ApiError error;
    }

    [Serializable]
    public class ApiError
    {
        public string code;
    }

    [Serializable]
    public class AuthReply
    {
        public string csrfToken;
        public UserDto user;
    }

    [Serializable]
    public class UserDto
    {
        public string id, displayName, role;
    }

    [Serializable]
    public class LoginBody
    {
        public string username, password;
    }

    [Serializable]
    public class PortalLoginBody : LoginBody
    {
        public string portal = "STUDENT";
    }

    [Serializable]
    public class LevelsReply
    {
        public LevelDto[] levels;
    }

    [Serializable]
    public class LevelDto
    {
        public string id, title;
        public bool isUnlocked;
        public int bestStars;
    }

    [Serializable]
    public class StartBody
    {
        public string levelId, mode = "CLASSIC_QUIZ", requestId;
    }

    [Serializable]
    public class SessionReply
    {
        public string id, status;
        public int totalItems;
    }

    [Serializable]
    public class QuestionDto
    {
        public string id, status, text, deadlineAt, serverTime;
        public int sequence, totalItems;
        public OptionDto[] options;
    }

    [Serializable]
    public class OptionDto
    {
        public string id, text;
    }

    [Serializable]
    public class AnswerBody
    {
        public string itemId, selectedOptionId;
    }

    [Serializable]
    public class FeedbackDto
    {
        public bool correct, timedOut;
        public int awardedScore, speedBonus, comboBonus, totalScore, streak;
    }

    [Serializable]
    public class ResultDto
    {
        public string sessionId, levelId, status;
        public int score, correctUnits, totalUnits, stars;
        public float accuracy;
    }

    [Serializable]
    public class HistoryReply
    {
        public ResultDto[] results;
    }
}
