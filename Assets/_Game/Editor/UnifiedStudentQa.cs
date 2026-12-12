using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Practice;
using GameGiaoDuc.Slice;
using TMPro;
using UnityEditor;
using UnityEngine;
using UnityEngine.UI;

// Explicit Editor-only integration runner. No credentials or hooks in release players.
[InitializeOnLoad]
public static class UnifiedStudentQa
{
    [Serializable]
    class Credentials
    {
        public string username, password;
    }

    [Serializable]
    class Fixture
    {
        public string endpoint, username, password, classCode, expiredRunId;
        public Credentials teacher;
    }

    const string Evidence = UnifiedStudentBuild.Evidence;
    static readonly BindingFlags Private = BindingFlags.Instance | BindingFlags.NonPublic;
    static readonly Stack<IEnumerator> steps = new Stack<IEnumerator>();
    static readonly List<string> passed = new List<string>();
    static LearningPathController c;
    static StudentWorkspaceView w;
    static Fixture f;
    static double began;
    static string resultFile = "editor-qa.txt";
    static AsyncOperation pendingOperation;

    static UnifiedStudentQa()
    {
        EditorApplication.update += Tick;
    }

    [MenuItem("GameGiaoDuc/Student/QA Unified Student Flow (Play Mode)")]
    public static void Run()
    {
        Prepare();
        resultFile = "editor-qa.txt";
        steps.Push(Flow());
    }

    [MenuItem("GameGiaoDuc/Student/QA Expired Pending Answer (Play Mode)")]
    public static void RunExpired()
    {
        Prepare();
        resultFile = "expired-pending-qa.txt";
        steps.Push(ExpiredFlow());
    }

    static void Prepare()
    {
        if (!Application.isPlaying || steps.Count > 0)
            throw new InvalidOperationException("Enter Play first; no concurrent QA.");
        f = JsonUtility.FromJson<Fixture>(File.ReadAllText("Backend/.runtime/unified-student-fixture.json"));
        if (f.endpoint != "http://localhost:3101/api/v1")
            throw new InvalidOperationException("Disposable QA service only.");
        c = UnityEngine.Object.FindFirstObjectByType<LearningPathController>();
        w = c.workspace;
        passed.Clear();
        pendingOperation = null;
        began = EditorApplication.timeSinceStartup;
        Directory.CreateDirectory(Evidence);
    }

    static void Tick()
    {
        if (steps.Count == 0)
            return;
        try
        {
            if (!Application.isPlaying || EditorApplication.timeSinceStartup - began > 420)
                throw new Exception("QA stopped or exceeded seven minutes.");
            if (pendingOperation != null)
            {
                if (!pendingOperation.isDone)
                    return;
                pendingOperation = null;
            }
            var current = steps.Peek();
            if (!current.MoveNext())
            {
                steps.Pop();
                return;
            }
            if (current.Current is IEnumerator child)
                steps.Push(child);
            else if (current.Current is AsyncOperation operation)
                pendingOperation = operation;
        }
        catch (Exception error)
        {
            steps.Clear();
            File.WriteAllText(
                Evidence + resultFile,
                "FAIL " + error.GetBaseException().Message + "\n" + string.Join("\n", passed));
            Debug.LogError("UNIFIED_STUDENT_QA_FAIL " + error.GetBaseException().Message);
        }
    }

    static T Field<T>(string name) => (T)typeof(LearningPathController).GetField(name, Private).GetValue(c);

    static void Set(
        string name,
        object value) => typeof(LearningPathController).GetField(name, Private).SetValue(c, value);

    static void Call(
        string method,
        params object[] args) => typeof(LearningPathController).GetMethod(method, Private).Invoke(c, args);

    static UiScreen Screen() => c.GetComponent<LearningSceneScreens>().bindings.Select(b => b.instance)
        .First(s => s.gameObject.activeInHierarchy && s.transform.parent.name == "Body");

    static UiScreen Current() => c.GetComponent<LearningSceneScreens>().bindings.Select(b => b.instance)
        .First(s => s.gameObject.activeInHierarchy && s.gameObject.name.StartsWith(c.view.Screen));

    static UiScreen Modal() => c.GetComponent<LearningSceneScreens>().bindings.Where(b => b.key == "modal")
        .Select(b => b.instance)
        .First(s => s.gameObject.activeInHierarchy);

    static void Check(string name, bool value)
    {
        if (!value)
            throw new Exception(name);
        passed.Add(name);
    }

    static void Click(Button b)
    {
        if (!b || !b.gameObject.activeInHierarchy || !b.interactable)
            throw new Exception("Button unavailable: " + b?.name);
        b.onClick.Invoke();
    }

    static IEnumerator Pause(float seconds = .2f)
    {
        double until = EditorApplication.timeSinceStartup + seconds;
        while (EditorApplication.timeSinceStartup < until)
            yield return null;
    }

    static IEnumerator Idle()
    {
        yield return Pause();
        double until = EditorApplication.timeSinceStartup + 35;
        while (Field<bool>("busy") && EditorApplication.timeSinceStartup < until)
            yield return null;
        Check("request completed", !Field<bool>("busy"));
    }

    static IEnumerator Capture(string name)
    {
        Canvas.ForceUpdateCanvases();
        yield return Pause();
        ScreenCapture.CaptureScreenshot(Evidence + name + ".png");
        yield return Pause(.4f);
    }

    static IEnumerator Login(string username, string password, bool allowed = true, string expected = "topics")
    {
        Call("ShowLogin");
        var s = c.GetComponent<LearningSceneScreens>().Get("login", c.view.ui.login);
        s.inputs[0].text = username;
        s.inputs[1].text = password;
        s.inputs[2].text = f.endpoint;
        Click(s.buttons[0]);
        yield return Idle();
        Check(
            allowed ? "student login" : "wrong-role rejected",
            allowed ? c.view.Screen == expected : Field<string>("lastError") == "LOGIN_PORTAL_MISMATCH");
        Check("password cleared after submit", s.inputs[1].text == "");
    }

    static IEnumerator Flow()
    {
        File.WriteAllText(Evidence + "editor-qa.txt", "RUNNING");
        yield return Idle();
        Set("endpoint", f.endpoint);
        var api = Field<SliceApi>("api");
        api.BaseUrl = f.endpoint;
        yield return api.Send<AuthReply>("/auth/csrf", null, r => api.Csrf = r.csrfToken, e => throw new Exception(e));
        yield return api.Send<AuthReply>("/auth/logout", "{}", _ => { }, e =>
        {
            if (e != "LOGIN_REQUIRED")
                throw new Exception(e);
        });
        Set("studentRunId", null);
        Set("studentAccountId", null);
        Call("ShowLogin");
        Call("StudentEntry");
        yield return Capture("editor-01-entry");
        Click(Current().buttons[1]);
        var registration = Current();
        registration.inputs[0].text = "native-ui-" + Guid.NewGuid().ToString("N").Substring(0, 12);
        registration.inputs[1].text = "Học sinh bản Unity";
        registration.inputs[3].text = registration.inputs[4].text = "native-ui-password-qa";
        // Entry registration initially uses the normal host; switch before any request.
        Set("endpoint", f.endpoint);
        Field<SliceApi>("api").BaseUrl = f.endpoint;
        Click(registration.buttons[0]);
        yield return Idle();
        Check("native student registration", registration.texts[2].text.Contains("Đã tạo"));
        yield return Login(f.teacher.username, f.teacher.password, false);
        yield return Login(f.username, f.password);
        yield return Capture("editor-02-curriculum");
        Call("OpenClassrooms");
        yield return Idle();
        var classes = Current();
        classes.inputs[0].text = f.classCode;
        Click(classes.buttons[3]);
        yield return Idle();
        Check("joined classroom retained", Field<ClassroomsDto>("classrooms").classrooms.Length == 1);
        yield return Capture("editor-03-classes");
        Click(Current().content.GetComponentInChildren<StudentCardView>().action);
        yield return Idle();
        Check("one-set class skips duplicate selection", c.view.Screen == "student-games");
        yield return Capture("editor-04-chooser");
        for (int mode = 0; mode < 3; mode++)
        {
            Click(w.familyButtons[0]);
            Click(w.classicButtons[mode]);
            Click(Current().buttons[1]);
            yield return Idle();
            int count = mode == 2 ? 5 : 10;
            for (int index = 0; index < count; index++)
            {
                var run = Field<StudentPracticeRun>("studentRun");
                Check("API practice item " + mode + "/" + index, run.feedback.Length == index);
                var question = run.questions[index];
                var s = c.GetComponent<LearningSceneScreens>().Get(
                    mode == 2 ? "board" : "question",
                    mode == 2 ? c.view.ui.matching : mode == 1 ? c.view.ui.trueFalse : c.view.ui.question);
                Check("practice timer hidden", !s.timerFill.gameObject.activeSelf);
                if (mode == 2)
                {
                    var board = s.GetComponent<MatchingBoardView>();
                    foreach (var left in question.left)
                    {
                        string right = left.text == "Một" ? "1" : left.text == "Hai" ? "2" : "3";
                        board.SelectLeft(left.id);
                        board.SelectRight(question.right.First(x => x.text == right).id);
                    }
                    Click(board.submit);
                }
                else
                {
                    string id = index == 0 && mode == 0 ? "b" : mode == 0 ? "a" : "true";
                    var option = s.content.GetComponentsInChildren<Button>().First(b => b.GetComponentInChildren<TextMeshProUGUI>().text.EndsWith(
                        question.options.First(o => o.id == id).text));
                    Click(option);
                }
                yield return Idle();
                Check("practice feedback screen", c.view.Screen == "practice-feedback");
                if (index == 0)
                    yield return Capture("editor-feedback-" + mode);
                var feedback = c.GetComponent<LearningSceneScreens>().Get(
                    "feedback",
                    mode == 2 ? c.view.ui.matchingFeedback : c.view.ui.feedback);
                Check(
                    "practice has learning stats",
                    feedback.GetComponent<LessonVisuals>().speedValue.text == (mode == 2 ? "3" : "1"));
                Click(feedback.buttons[0]);
                yield return Pause();
            }
            Check("practice result native", c.view.Screen == "student-practice-results");
            yield return Capture("editor-results-" + mode);
            if (mode == 0)
            {
                Click(Current().buttons[0]);
                Check(
                    "read-only wrong-answer review",
                    c.view.Screen == "student-review" && Current().texts[4].text.Contains("Hai cộng hai"));
                yield return Capture("editor-review");
                Click(Current().buttons[0]);
            }
            Click(Current().buttons[2]);
            yield return Idle();
            Check("result returns to native set", c.view.Screen == "student-games");
        }
        // Leave and resume a partially answered run using stored server feedback.
        Click(w.classicButtons[0]);
        Click(Current().buttons[1]);
        yield return Idle();
        var quiz = c.GetComponent<LearningSceneScreens>().Get("question", c.view.ui.question);
        Click(quiz.content.GetComponentsInChildren<Button>()[0]);
        yield return Idle();
        Click(c.GetComponent<LearningSceneScreens>().Get("feedback", c.view.ui.feedback).buttons[0]);
        Call("StudentLeave");
        Click(Modal().buttons[1]);
        yield return Idle();
        Call("StudentHistory");
        yield return Idle();
        yield return Capture("editor-history");
        Click(Current().content.GetComponentsInChildren<StudentCardView>()[0].action);
        yield return Idle();
        Check(
            "resume next unanswered item",
            Field<StudentPracticeRun>("studentRun").feedback.Length == 1 && c.view.Screen == "practice-question");
        Call("StudentLeave");
        Click(Modal().buttons[1]);
        yield return Idle();
        for (int family = 1; family < 3; family++)
        {
            Click(w.familyButtons[family]);
            Click(Current().buttons[1]);
            yield return Idle();
            yield return Pause(1);
            var root = family == 1 ? w.defenseRoot : w.brawlRoot;
            Check(
                "arcade embedded " + family,
                root.activeInHierarchy
                    && !w.learning.GetComponentInChildren<UiShell>(true).GetComponent<Canvas>().enabled);
            yield return Capture("editor-arcade-" + family);
            Click(root.GetComponent<StudentArcadeHost>().exit);
            yield return Idle();
            Check("arcade returns without browser " + family, c.view.Screen == "student-games" && !root.activeSelf);
        }
        Call("StudentAccount");
        yield return Idle();
        yield return Capture("editor-account");
        var account = Current();
        account.inputs[0].text = "Tên mới của học sinh QA";
        Click(account.buttons[0]);
        yield return Idle();
        Check("profile edits authored instance", Current().inputs[0].text == "Tên mới của học sinh QA");
        Call("Logout");
        yield return Idle();
        Check("logout native login", c.view.Screen == "login");
        Call("StudentForgot");
        var forgot = Current();
        forgot.inputs[0].text = "nobody@example.invalid";
        Click(forgot.buttons[0]);
        yield return Idle();
        Check("native recovery generic response", forgot.texts[2].text.Length > 0);
        yield return Capture("editor-recovery");
        File.WriteAllText(
            Evidence + "editor-qa.txt",
            "PASS " + passed.Count + " checks\n" + string.Join("\n", passed) + "\n" + DateTime.UtcNow.ToString("o"));
        Debug.Log("UNIFIED_STUDENT_EDITOR_QA_PASS");
    }

    static IEnumerator ExpiredFlow()
    {
        File.WriteAllText(Evidence + "expired-pending-qa.txt", "RUNNING");
        yield return Idle();
        yield return Login(f.username, f.password);
        StudentPracticeRun run = null;
        yield return Field<SliceApi>("api").Send<StudentPracticeRun>(
            "/practice/runs/" + f.expiredRunId,
            null,
            r => run = r,
            e => throw new Exception(e));
        Check("server confirms expired run", run.status == "EXPIRED" && run.feedback.Length < run.questions.Length);
        int stored = run.feedback.Length;
        Set("studentRunId", f.expiredRunId);
        Set("studentRun", run);
        Set("studentPendingIndex", stored);
        Set(
            "studentPending",
            JsonUtility.ToJson(new StudentOptionAnswer
            {
                index = stored,
                optionId = run.questions[stored].options[0].id
            }));
        yield return Login(f.username, f.password, true, "student-practice-results");
        Check("expired pending cleared", Field<string>("studentPending") == null);
        Check(
            "expired results remain read only",
            !Current().buttons[3].gameObject.activeSelf && Field<string>("lastError") == null);
        Check("expired answers retained", Field<StudentPracticeRun>("studentRun").feedback.Length == stored);
        Set("studentPendingIndex", stored);
        Set(
            "studentPending",
            JsonUtility.ToJson(new StudentOptionAnswer
            {
                index = stored,
                optionId = run.questions[stored].options[0].id
            }));
        Call("StudentRetrySubmit");
        yield return Idle();
        Check(
            "expired retry shows saved results without resubmission",
            c.view.Screen == "student-practice-results"
                && Field<string>("studentPending") == null
                && Field<string>("lastError") == null);
        yield return Capture("editor-expired-pending-fixed");
        Click(Current().buttons[2]);
        yield return Idle();
        Check("expired result returns to same set", c.view.Screen == "student-games");
        File.WriteAllText(
            Evidence + "expired-pending-qa.txt",
            "PASS real expired API run, pending login reconciliation does not submit; stored="
                + stored
                + "\n"
                + string.Join("\n", passed));
        Debug.Log("UNIFIED_EXPIRED_PENDING_PASS");
        EditorApplication.isPlaying = false;
    }
}
