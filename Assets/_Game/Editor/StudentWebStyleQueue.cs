using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;

[InitializeOnLoad]
public static class StudentWebStyleQueue
{
    const string Root = StudentWebFidelity.Evidence, Key = "GameGiaoDuc.StudentWebStyle.Stage";
    static double after;
    static double traceAfter;

    static StudentWebStyleQueue()
    {
        after = EditorApplication.timeSinceStartup + 5;
        EditorApplication.update += Update;
    }

    static void Stage(string stage)
    {
        SessionState.SetString(Key, stage);
        after = EditorApplication.timeSinceStartup + 3;
    }

    static void Update()
    {
        if (EditorApplication.timeSinceStartup < after
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || EditorApplication.isPlayingOrWillChangePlaymode && !EditorApplication.isPlaying)
            return;
        string stage = SessionState.GetString(Key, "");
        if (EditorApplication.timeSinceStartup > traceAfter && stage != "")
        {
            File.WriteAllText(
                Root + "stage.txt",
                stage
                    + " hierarchy="
                    + SessionState.GetString("GameGiaoDuc.HierarchyAuthoring.Stage", "")
                    + " playing="
                    + Application.isPlaying
                    + "\n"
                    + DateTime.UtcNow.ToString("o"));
            traceAfter = EditorApplication.timeSinceStartup + 10;
        }
        try
        {
            if (stage == "")
            {
                if (File.Exists(Root + "style.running") && !EditorApplication.isPlaying)
                {
                    Stage("refresh");
                    return;
                }
                if (!File.Exists(Root + "style.request"))
                    return;
                if (EditorApplication.isPlaying)
                {
                    EditorApplication.isPlaying = false;
                    return;
                }
                if (File.Exists(Root + "error.txt"))
                    File.Move(Root + "error.txt", Root + "earlier-error-" + DateTime.UtcNow.Ticks + ".txt");
                File.Move(Root + "style.request", Root + "style.running");
                Stage("refresh");
                return;
            }
            // Refresh imports changed scripts and schedules Unity compilation itself.
            // A second unconditional compile adds another expensive domain reload.
            if (stage == "refresh")
            {
                Stage("compile");
                AssetDatabase.Refresh();
                return;
            }
            if (stage == "compile")
            {
                StudentWebFidelity.Apply();
                SessionState.SetString(Key + ".started", DateTime.UtcNow.ToString("o"));
                Stage("home");
                EditorApplication.isPlaying = true;
                return;
            }
            if (stage == "checks")
            {
                const string failure = "production/qa/evidence/hierarchy-authoring/queue-error.txt";
                if (File.Exists(failure)
                    && File.GetLastWriteTimeUtc(failure) > DateTime.Parse(
                        SessionState.GetString(Key + ".started", ""),
                        null,
                        System.Globalization.DateTimeStyles.RoundtripKind).ToUniversalTime())
                    throw new Exception(File.ReadAllText(failure));
                const string check = "production/qa/evidence/hierarchy-authoring/queue-result.txt";
                if (!File.Exists(check)
                    || File.GetLastWriteTimeUtc(check) < DateTime.Parse(
                        SessionState.GetString(Key + ".started", ""),
                        null,
                        System.Globalization.DateTimeStyles.RoundtripKind).ToUniversalTime())
                    return;
                if (EditorApplication.isPlaying)
                    return;
                EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
                Stage("home");
                EditorApplication.isPlaying = true;
                return;
            }
            if (stage == "home" && EditorApplication.isPlaying)
            {
                HierarchyAuthoring.CheckLearning();
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                var c = v.GetComponent<LearningPathController>();
                c.StopAllCoroutines();
                c.enabled = false;
                v.Busy(false);
                int curriculum = 0, classes = 0, history = 0, logout = 0, settings = 0;
                v.Home(
                    "Bạn học",
                    () => curriculum++,
                    () => classes++,
                    () => history++,
                    () => logout++,
                    () => settings++);
                var home = v.GetComponent<LearningSceneScreens>().Get("home", v.ui.home);
                foreach (var b in home.buttons)
                    b.onClick.Invoke();
                if (curriculum != 1 || classes != 1 || history != 1 || logout != 1 || settings != 1)
                    throw new Exception("Home callbacks did not bind once.");
                ScreenCapture.CaptureScreenshot(Root + "unity-home.png");
                Stage("home-scroll");
                return;
            }
            if (stage == "home-scroll")
            {
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                var home = v.GetComponent<LearningSceneScreens>().Get("home", v.ui.home);
                home.scrolls[0].verticalNormalizedPosition = .45f;
                ScreenCapture.CaptureScreenshot(Root + "unity-home-scroll.png");
                Stage("topics");
                return;
            }
            if (stage == "topics")
            {
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                v.Topics(
                    new TopicsDto
                    {
                        topics = new[] {
                        new TopicDto { title = "Toán học" },
                        new TopicDto { title = "Khoa học" }
                        }
                    },
                    _ => { },
                    () => { },
                    () => { },
                    () => { },
                    "Giáo trình");
                ScreenCapture.CaptureScreenshot(Root + "unity-curriculum.png");
                Stage("quiz");
                return;
            }
            if (stage == "quiz")
            {
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                v.Question(
                    new PathQuestionDto
                    {
                        sequence = 1,
                        totalItems = 10,
                        text = "Hai phần tư bằng một phần hai. Đâu là đáp án đúng?",
                        allowedSeconds = 15,
                        options = new[] {
                            new OptionDto { id = "a", text = "Bằng nhau" },
                            new OptionDto { id = "b", text = "Không bằng nhau" }
                            }
                    },
                    _ => { },
                    () => { });
                ScreenCapture.CaptureScreenshot(Root + "unity-quiz.png");
                Stage("error");
                return;
            }
            if (stage == "error")
            {
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                v.Error(
                    "Chưa nhận được phản hồi. Kiểm tra kết nối rồi thử lại; kết quả đã lưu vẫn được giữ.",
                    () => { },
                    () => { });
                ScreenCapture.CaptureScreenshot(Root + "unity-notice.png");
                Stage("login");
                return;
            }
            if (stage == "login")
            {
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                v.Login("http://localhost:3100/api/v1", (a, b, c) => { });
                v.Busy(false);
                var login = v.GetComponent<LearningSceneScreens>().Get("login", v.ui.login);
                var extras = login.GetComponent<StudentLoginExtras>();
                var routes = new System.Collections.Generic.List<string>();
                extras.Initialize("http://localhost:3100/api/v1", routes.Add);
                extras.password.text = "fixture";
                extras.passwordToggle.onClick.Invoke();
                if (extras.password.contentType != TMPro.TMP_InputField.ContentType.Standard)
                    throw new Exception("Password visibility toggle failed.");
                extras.Initialize("http://localhost:3100/api/v1", routes.Add);
                if (extras.password.contentType != TMPro.TMP_InputField.ContentType.Password)
                    throw new Exception("Password must be masked on re-entry.");
                extras.password.text = "";
                extras.recovery.onClick.Invoke();
                extras.back.onClick.Invoke();
                if (routes.Count != 2
                    || routes[0] != "http://localhost:3100/cms/#forgot"
                    || routes[1] != "http://localhost:3100/cms/#home")
                    throw new Exception("Existing portal links changed.");
                var endpoint = login.inputs[2];
                endpoint.text = "http://localhost:3999/api/v1";
                extras.back.onClick.Invoke();
                if (routes.Count != 3 || routes[2] != "http://localhost:3999/cms/#home")
                    throw new Exception("Link ignored the edited server endpoint.");
                endpoint.text = "server";
                extras.back.onClick.Invoke();
                if (routes.Count != 3 || login.GetComponent<LoginPortalLinks>().accountHelp.text != "URL chưa hợp lệ.")
                    throw new Exception("Invalid endpoint link must show an error without navigation.");
                v.Login("http://localhost:3100/api/v1", (a, b, c) => { });
                ScreenCapture.CaptureScreenshot(Root + "unity-login.png");
                Stage("login-scroll");
                return;
            }
            if (stage == "login-scroll")
            {
                var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
                v.GetComponent<LearningSceneScreens>().Get(
                    "login",
                    v.ui.login).scrolls[0].verticalNormalizedPosition = .3f;
                ScreenCapture.CaptureScreenshot(Root + "unity-login-scroll.png");
                Stage("exit");
                return;
            }
            if (stage == "exit")
            {
                Stage("done");
                EditorApplication.isPlaying = false;
                return;
            }
            if (stage == "done" && !EditorApplication.isPlaying)
            {
                File.WriteAllText(
                    Root + "result.txt",
                    "PASS original web layout,16 roots, Home callbacks/scroll, password mask/link checks and shared51 interaction checks; unchanged arcade checks not repeated; screenshots captured\n"
                        + DateTime.UtcNow.ToString("o"));
                File.Move(Root + "style.running", Root + "style.completed-" + DateTime.UtcNow.Ticks);
                SessionState.SetString(Key, "");
            }
        }
        catch (Exception e)
        {
            Directory.CreateDirectory(Root);
            File.WriteAllText(Root + "error.txt", stage + "\n" + e);
            if (File.Exists(Root + "style.running"))
                File.Move(Root + "style.running", Root + "style.failed-" + DateTime.UtcNow.Ticks);
            SessionState.SetString(Key, "");
            if (EditorApplication.isPlaying)
                EditorApplication.isPlaying = false;
            Debug.LogException(e);
        }
    }
}
