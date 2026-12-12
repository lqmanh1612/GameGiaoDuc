using System;
using System.Collections;
using UnityEngine;

namespace GameGiaoDuc.Slice
{
    public sealed class VerticalSliceClient : MonoBehaviour
    {
        private readonly SliceApi api = new SliceApi();
        private string username = "demo", password = "", endpoint = "http://localhost:3100/api/v1";
        private string screen = "login", error = "", sessionId, displayName;
        private bool busy;
        private Action retry;
        private LevelsReply levels;
        private QuestionDto question;
        private FeedbackDto feedback;
        private ResultDto result;
        private HistoryReply history;
        private float expires;
        private GUIStyle titleStyle, bodyStyle, optionStyle;
        private Vector2 scroll;
#if UNITY_EDITOR || DEVELOPMENT_BUILD
        [Serializable]
        private class SmokeCredentials
        {
            public string DEMO_USERNAME, DEMO_PASSWORD;
        }

        private bool smoke;
        private string evidencePath;
#endif
        private void Start()
        {
            Application.runInBackground = true;
            if (Application.platform == RuntimePlatform.WebGLPlayer
                && Uri.TryCreate(Application.absoluteURL, UriKind.Absolute, out var uri))
                endpoint = uri.GetLeftPart(UriPartial.Authority) + "/api/v1";
#if UNITY_EDITOR || DEVELOPMENT_BUILD
            var args = Environment.GetCommandLineArgs();
            for (var i = 0; i + 1 < args.Length; i++)
            {
                if (args[i] == "--slice-evidence")
                    evidencePath = args[i + 1];
                if (args[i] == "--slice-smoke-credentials")
                {
                    var credentials = JsonUtility.FromJson<SmokeCredentials>(System.IO.File.ReadAllText(args[i + 1]));
                    username = credentials.DEMO_USERNAME;
                    password = credentials.DEMO_PASSWORD;
                    smoke = true;
                }
            }
            if (smoke)
                Login();
#endif
        }

        private void Run(IEnumerator action, Action again)
        {
            if (busy)
                return;
            busy = true;
            error = "";
            retry = again;
            StartCoroutine(Finish(action));
        }

        private IEnumerator Finish(IEnumerator action)
        {
            yield return action;
            busy = false;
        }

        private void Fail(string message)
        {
            error = message;
        }

        private void Login()
        {
            api.BaseUrl = endpoint;
            Run(LoginFlow(), Login);
        }

        private IEnumerator LoginFlow()
        {
            var ready = false;
            yield return api.Send<AuthReply>("/auth/csrf", null, r =>
            {
                api.Csrf = r.csrfToken;
                ready = true;
            }, Fail);
            if (!ready)
                yield break;
            ready = false;
            yield return api.Send<AuthReply>("/auth/login", JsonUtility.ToJson(new LoginBody
            {
                username = username,
                password = password
            }), r =>
        {
            api.Csrf = r.csrfToken;
            displayName = r.user.displayName;
            password = "";
            ready = true;
        }, Fail);
            if (ready)
                yield return LoadLevels();
        }

        private IEnumerator LoadLevels()
        {
            yield return api.Send<LevelsReply>("/levels", null, r =>
            {
                levels = r;
                screen = "levels";
            }, Fail);
        }

        private void StartLevel(LevelDto level)
        {
            var body = JsonUtility.ToJson(new StartBody { levelId = level.id, requestId = Guid.NewGuid().ToString() });
            Action send = null;
            send = () => Run(StartFlow(body), send);
            send();
        }

        private IEnumerator StartFlow(string body)
        {
            var ready = false;
            yield return api.Send<SessionReply>("/game-sessions", body, r =>
            {
                sessionId = r.id;
                ready = true;
            }, Fail);
            if (ready)
                yield return Current();
        }

        private void Next()
        {
            Run(Current(), Next);
        }

        private IEnumerator Current()
        {
            var finish = false;
            yield return api.Send<QuestionDto>("/game-sessions/" + sessionId + "/current-item", null, r =>
            {
                if (r.status == "READY_TO_FINISH" || r.status == "COMPLETED")
                {
                    finish = true;
                    return;
                }
                question = r;
                screen = "question";
                expires = Time.realtimeSinceStartup
                    + (float)(DateTimeOffset.Parse(r.deadlineAt) - DateTimeOffset.Parse(r.serverTime)).TotalSeconds;
            }, Fail);
            if (finish)
                yield return api.Send<ResultDto>("/game-sessions/" + sessionId + "/finish", "{}", r =>
                {
                    result = r;
                    screen = "result";
                }, Fail);
        }

        private void Answer(string selected)
        {
            // JsonUtility does not serialize null strings as JSON null. Timeout has an explicit null payload.
            var body = selected == null
                ? "{\"itemId\":\"" + question.id + "\",\"selectedOptionId\":null}"
                : JsonUtility.ToJson(new AnswerBody { itemId = question.id, selectedOptionId = selected });
            Action send = null;
            send = () => Run(api.Send<FeedbackDto>("/game-sessions/" + sessionId + "/submissions", body, r =>
            {
                feedback = r;
                screen = "feedback";
            }, Fail), send);
            send();
        }

        private void History()
        {
            Run(api.Send<HistoryReply>("/history", null, r =>
            {
                history = r;
                screen = "history";
            }, Fail), History);
        }

        private void Logout()
        {
            Run(api.Send<AuthReply>("/auth/logout", "{}", _ =>
            {
                api.Csrf = null;
                screen = "login";
                sessionId = null;
            }, Fail), Logout);
        }

        private void Update()
        {
            if (!busy && error.Length == 0 && screen == "question" && Time.realtimeSinceStartup >= expires)
                Answer(null);
#if UNITY_EDITOR || DEVELOPMENT_BUILD
            if (!smoke || busy || error.Length != 0)
                return;
            if (screen == "levels" && levels.levels.Length > 0)
                StartLevel(levels.levels[0]);
            else if (screen == "question")
                Answer(question.options[0].id);
            else if (screen == "feedback")
                Next();
            else if (screen == "result")
            {
                smoke = false;
                StartCoroutine(SaveEvidence());
            }
#endif
        }
#if UNITY_EDITOR || DEVELOPMENT_BUILD
        // Development builds only. Used by the browser test harness without putting credentials in URLs or build assets.
        public void SmokeLogin(string credentialsJson)
        {
            var credentials = JsonUtility.FromJson<SmokeCredentials>(credentialsJson);
            username = credentials.DEMO_USERNAME;
            password = credentials.DEMO_PASSWORD;
            smoke = true;
            Login();
        }

        private IEnumerator SaveEvidence()
        {
            yield return new WaitForEndOfFrame();
            Debug.Log("SLICE_SMOKE_RESULT " + JsonUtility.ToJson(result));
            if (!string.IsNullOrEmpty(evidencePath) && Application.platform != RuntimePlatform.WebGLPlayer)
            {
                System.IO.Directory.CreateDirectory(evidencePath);
                System.IO.File.WriteAllText(
                    System.IO.Path.Combine(evidencePath, "windows-result.json"),
                    JsonUtility.ToJson(result, true));
                ScreenCapture.CaptureScreenshot(System.IO.Path.Combine(evidencePath, "windows-result.png"));
            }
        }
#endif
        private void OnGUI()
        {
            if (titleStyle == null)
            {
                titleStyle = new GUIStyle(GUI.skin.label)
                {
                    fontSize = 30,
                    fontStyle = FontStyle.Bold,
                    wordWrap = true
                };
                bodyStyle = new GUIStyle(GUI.skin.label) { fontSize = 20, wordWrap = true };
                optionStyle = new GUIStyle(GUI.skin.button)
                {
                    fontSize = 20,
                    wordWrap = true,
                    padding = new RectOffset(16, 16, 12, 12)
                };
            }
            var scale = Mathf.Min(Screen.width / 1000f, Screen.height / 720f);
            GUI.matrix = Matrix4x4.TRS(Vector3.zero, Quaternion.identity, new Vector3(scale, scale, 1));
            var width = Screen.width / scale;
            GUI.Box(new Rect((width - 880) / 2, 30, 880, 655), "");
            GUILayout.BeginArea(new Rect((width - 800) / 2, 50, 800, 615));
            GUILayout.Label("KHÁM PHÁ TRI THỨC", titleStyle);
            GUILayout.Label("Học qua từng câu hỏi · Lưu tiến trình của bạn", bodyStyle);
            GUILayout.Space(18);
            GUI.enabled = !busy;
            scroll = GUILayout.BeginScrollView(scroll);
            if (screen == "login")
            {
                GUILayout.Label("Đăng nhập tài khoản học tập", bodyStyle);
                if (Application.platform != RuntimePlatform.WebGLPlayer)
                {
                    GUILayout.Label("API URL");
                    endpoint = GUILayout.TextField(endpoint, 300, GUILayout.Height(32));
                }
                GUILayout.Label("Tên đăng nhập");
                username = GUILayout.TextField(username, 80, GUILayout.Height(36));
                GUILayout.Label("Mật khẩu");
                password = GUILayout.PasswordField(password, '•', 128, GUILayout.Height(36));
                GUILayout.Space(12);
                if (GUILayout.Button("Đăng nhập", optionStyle))
                    Login();
            }
            else if (screen == "levels")
            {
                GUILayout.Label("Xin chào, " + displayName, bodyStyle);
                GUILayout.Label("Chọn đáp án trong thời gian cho phép. Máy chủ chấm điểm và lưu kết quả.", bodyStyle);
                if (levels.levels.Length == 0)
                    GUILayout.Label("Chưa có nội dung được xuất bản.", bodyStyle);
                foreach (var level in levels.levels)
                {
                    GUI.enabled = !busy && level.isUnlocked;
                    if (GUILayout.Button(level.title + " · " + level.bestStars + " ★", optionStyle))
                        StartLevel(level);
                }
                GUI.enabled = !busy;
                if (GUILayout.Button("Lịch sử kết quả", optionStyle))
                    History();
                if (GUILayout.Button("Đăng xuất", optionStyle))
                    Logout();
            }
            else if (screen == "question")
            {
                GUILayout.Label(
                    "Câu "
                        + question.sequence
                        + "/"
                        + question.totalItems
                        + "     Còn "
                        + Mathf.CeilToInt(Mathf.Max(0, expires - Time.realtimeSinceStartup))
                        + " giây",
                    bodyStyle);
                GUILayout.Space(12);
                GUILayout.Label(question.text, titleStyle);
                GUILayout.Space(16);
                foreach (var option in question.options)
                    if (GUILayout.Button(option.text, optionStyle, GUILayout.MinHeight(50)))
                        Answer(option.id);
            }
            else if (screen == "feedback")
            {
                GUILayout.Label(
                    feedback.timedOut ? "Đã hết thời gian" : feedback.correct ? "Chính xác!" : "Chưa chính xác",
                    titleStyle);
                GUILayout.Label(
                    "+"
                        + feedback.awardedScore
                        + " điểm · Thưởng tốc độ "
                        + feedback.speedBonus
                        + " · Combo "
                        + feedback.comboBonus,
                    bodyStyle);
                GUILayout.Label("Tổng điểm: " + feedback.totalScore, bodyStyle);
                if (GUILayout.Button("Tiếp tục", optionStyle))
                    Next();
            }
            else if (screen == "result")
            {
                GUILayout.Label("Kết quả đã lưu", titleStyle);
                GUILayout.Label(result.score + " điểm  ·  " + result.stars + " ★", titleStyle);
                GUILayout.Label(
                    "Đúng "
                        + result.correctUnits
                        + "/"
                        + result.totalUnits
                        + " · "
                        + result.accuracy.ToString("0.0")
                        + "%",
                    bodyStyle);
                GUILayout.Label("Mã lượt chơi: " + result.sessionId, bodyStyle);
                if (GUILayout.Button("Xem lịch sử", optionStyle))
                    History();
                if (GUILayout.Button("Về chọn cấp độ", optionStyle))
                    Run(LoadLevels(), () => Run(LoadLevels(), null));
            }
            else if (screen == "history")
            {
                GUILayout.Label("Lịch sử lưu trên máy chủ", titleStyle);
                foreach (var entry in history.results)
                    GUILayout.Label(
                        entry.score
                            + " điểm · "
                            + entry.correctUnits
                            + "/"
                            + entry.totalUnits
                            + " đúng · "
                            + entry.stars
                            + " ★",
                        bodyStyle);
                if (GUILayout.Button("Về chọn cấp độ", optionStyle))
                    Run(LoadLevels(), null);
                if (GUILayout.Button("Đăng xuất", optionStyle))
                    Logout();
            }
            GUILayout.EndScrollView();
            GUI.enabled = true;
            if (busy)
                GUILayout.Label("Đang trao đổi với máy chủ…", bodyStyle);
            if (error.Length != 0)
            {
                GUILayout.Label("Lỗi: " + error, bodyStyle);
                if (!busy && retry != null && GUILayout.Button("Thử lại", optionStyle))
                    retry();
                if (!busy && GUILayout.Button("Về đăng nhập", optionStyle))
                {
                    screen = "login";
                    error = "";
                }
            }
            GUILayout.EndArea();
        }
    }
}
