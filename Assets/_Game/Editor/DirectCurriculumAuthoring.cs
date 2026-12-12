using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;

public static class DirectCurriculumAuthoring
{
    public const string Evidence = "production/qa/evidence/direct-curriculum/";
    public const string BuildRoot = "Builds/DirectCurriculum20261123/";

    static void Backup(string path)
    {
        var dest = Evidence + "backups/" + path.Replace('/', '_');
        if (!File.Exists(dest))
            File.Copy(path, dest);
    }

    static void Header(UiShell shell, LearningTheme theme)
    {
        var parent = shell.motion.transform.parent;
        // The legacy template leaves Home null; its scene owns that reference.
        if (!shell.account)
        {
            var saved = parent.Find("Student account");
            shell.account = saved
                ? saved.GetComponent<Button>()
                : UiKit.Button(parent, "Tài khoản", 900, 34, 150, 44, theme, null);
        }
        var b = shell.account;
        b.name = "Student account";
        b.image.sprite = theme.rounded;
        b.image.type = Image.Type.Sliced;
        b.image.color = Color.clear;
        var r = (RectTransform)b.transform;
        r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1);
        r.anchoredPosition = new Vector2(900, -34);
        r.sizeDelta = new Vector2(150, 44);
        var t = b.GetComponentInChildren<TextMeshProUGUI>(true);
        t.text = "Tài khoản";
        t.font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>("Assets/_Game/UI/Fonts/StudentWebSans.asset");
        t.enableAutoSizing = false;
        t.fontSize = 14;
        t.fontStyle = FontStyles.Bold;
        t.color = theme.primary;
        t.characterSpacing = 0;
        t.alignment = TextAlignmentOptions.Center;
        t.rectTransform.anchorMin = t.rectTransform.anchorMax = t.rectTransform.pivot = new Vector2(0, 1);
        t.rectTransform.anchoredPosition = Vector2.zero;
        t.rectTransform.sizeDelta = new Vector2(150, 44);
        if (shell.home)
        {
            shell.home.GetComponentInChildren<TextMeshProUGUI>(true).text = "Giáo trình";
            shell.home.gameObject.SetActive(false);
        }
        b.gameObject.SetActive(false);
        EditorUtility.SetDirty(shell);
    }

    [MenuItem("GameGiaoDuc/UI/Skip Intermediate Student Home")]
    public static void Apply()
    {
        if (Application.isPlaying)
            throw new Exception("Stop Play before authoring navigation.");
        Directory.CreateDirectory(Evidence + "backups");
        var current = EditorSceneManager.GetActiveScene();
        if (current.isDirty)
            EditorSceneManager.SaveScene(current);
        const string canvas = "Assets/_Game/Prefabs/UI/Screens/LearningCanvas.prefab";
        Backup(canvas);
        Backup("Assets/_Game/Scenes/LearningPath.unity");
        var theme = AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");
        var root = PrefabUtility.LoadPrefabContents(canvas);
        try
        {
            Header(root.GetComponent<UiShell>(), theme);
            PrefabUtility.SaveAsPrefabAsset(root, canvas);
        }
        finally
        {
            PrefabUtility.UnloadPrefabContents(root);
        }
        EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
        var shell = v.GetComponentInChildren<UiShell>(true);
        Header(shell, theme);
        var screens = v.GetComponent<LearningSceneScreens>();
        foreach (var binding in screens.bindings)
            binding.instance.gameObject.SetActive(binding.key == "login");
        shell.overlay.gameObject.SetActive(false);
        foreach (var component in shell.GetComponentsInChildren<Component>(true))
            if (component && PrefabUtility.IsPartOfPrefabInstance(component))
                PrefabUtility.RecordPrefabInstancePropertyModifications(component);
        EditorSceneManager.MarkSceneDirty(EditorSceneManager.GetActiveScene());
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
        AssetDatabase.SaveAssets();
        File.WriteAllText(
            Evidence + "applied.txt",
            "PASS direct curriculum navigation, authored header account action, old Home retained inactive\n"
                + DateTime.UtcNow.ToString("o"));
    }
}

[InitializeOnLoad]
public static class DirectCurriculumChecks
{
    const string Root = DirectCurriculumAuthoring.Evidence, Key = "GameGiaoDuc.DirectCurriculum.QA";
    static double after;

    static DirectCurriculumChecks()
    {
        after = EditorApplication.timeSinceStartup + 3;
        EditorApplication.update += Tick;
    }

    static void Stage(string stage)
    {
        SessionState.SetString(Key, stage);
        after = EditorApplication.timeSinceStartup + 2;
    }

    static void Check(bool condition, string message)
    {
        if (!condition)
            throw new Exception(message);
    }

    static void Tick()
    {
        if (EditorApplication.timeSinceStartup < after
            || EditorApplication.isCompiling
            || EditorApplication.isUpdating
            || EditorApplication.isPlayingOrWillChangePlaymode && !EditorApplication.isPlaying)
            return;
        var stage = SessionState.GetString(Key, "");
        try
        {
            if (stage == "")
            {
                if (!File.Exists(Root + "qa.request"))
                    return;
                if (EditorApplication.isPlaying)
                    throw new Exception("Stop existing Play before navigation QA.");
                try
                {
                    File.Move(Root + "qa.request", Root + "qa.running");
                }
                catch (IOException)
                {
                    return;
                }
                DirectCurriculumAuthoring.Apply();
                Stage("checks");
                EditorApplication.isPlaying = true;
                return;
            }
            var v = UnityEngine.Object.FindFirstObjectByType<LearningPathView>();
            if (stage == "checks")
            {
                if (!EditorApplication.isPlaying)
                    return;
                HierarchyAuthoring.CheckLearning();
                v.GetComponent<LearningPathController>().enabled = false;
                v.Busy(false);
                var shell = v.GetComponentInChildren<UiShell>(true);
                int account = 0;
                v.SetAccountAction(() => account++);
                v.Topics(
                    new TopicsDto
                    {
                        topics = new[] { new TopicDto {
                        id = "preview",
                        title = "Toán cơ bản – Hành trình 5 bài"
                        } }
                    },
                    _ => { },
                    () => { },
                    () => { },
                    () => { },
                    "Giáo trình");
                Check(
                    shell.account && shell.account.gameObject.activeInHierarchy,
                    "Account action must be available from curriculum.");
                shell.account.onClick.Invoke();
                Check(account == 1, "Account callback must fire once.");
                v.Classrooms(
                    new ClassroomsDto { classrooms = new ClassroomDto[0] },
                    _ => { },
                    _ => { },
                    () => { },
                    () => { },
                    () => { },
                    null);
                Check(shell.account.gameObject.activeInHierarchy, "Account must be reachable from classes.");
                v.Login("http://localhost:3100/api/v1", (_, __, ___) => { });
                Check(!shell.account.gameObject.activeSelf, "Account link must be hidden before login.");
                v.Topics(
                    new TopicsDto
                    {
                        topics = new[] { new TopicDto {
                        id = "preview",
                        title = "Toán cơ bản – Hành trình 5 bài"
                        } }
                    },
                    _ => { },
                    () => { },
                    () => { },
                    () => { },
                    "Giáo trình");
                Check(
                    !v.GetComponent<LearningSceneScreens>().Get("home", v.ui.home).gameObject.activeSelf,
                    "Former Home must stay inactive.");
                Stage("capture");
                return;
            }
            if (stage == "capture")
            {
                ScreenCapture.CaptureScreenshot(Root + "editor-curriculum.png");
                Stage("exit");
                return;
            }
            if (stage == "exit")
            {
                EditorApplication.isPlaying = false;
                Stage("done");
                return;
            }
            if (stage == "done" && !EditorApplication.isPlaying)
            {
                File.WriteAllText(
                    Root + "checks.txt",
                    "PASS existing51 UI callbacks/16 roots plus authored header account visibility/callback and former Home inactive; real bootstrap/login redirect requires player API test\n"
                        + DateTime.UtcNow.ToString("o"));
                File.Move(Root + "qa.running", Root + "qa.completed-" + DateTime.UtcNow.Ticks);
                SessionState.SetString(Key, "");
                EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
            }
        }
        catch (Exception e)
        {
            Directory.CreateDirectory(Root);
            File.WriteAllText(Root + "qa-error.txt", stage + "\n" + e);
            if (File.Exists(Root + "qa.running"))
                File.Move(Root + "qa.running", Root + "qa.failed-" + DateTime.UtcNow.Ticks);
            SessionState.SetString(Key, "");
            if (EditorApplication.isPlaying)
                EditorApplication.isPlaying = false;
            Debug.LogException(e);
        }
    }
}
