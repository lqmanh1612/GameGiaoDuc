using System;
using System.IO;
using System.Linq;
using GameGiaoDuc.Learning;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.EventSystems;

[InitializeOnLoad]
public static class InteractionHighlightQa
{
    const string Key = "GameGiaoDuc.HighlightQa";

    static InteractionHighlightQa()
    {
        EditorApplication.update += Tick;
    }

    [MenuItem("GameGiaoDuc/UI/QA Interaction Highlights (Play Mode)")]
    public static void Batch()
    {
        InteractionHighlightAuthoring.Install();
        SessionState.SetInt(Key, 1);
        EditorApplication.isPlaying = true;
    }

    public static void BatchExisting()
    {
        var scene = EditorSceneManager.OpenScene("Assets/_Game/Scenes/LearningPath.unity");
        foreach (var root in scene.GetRootGameObjects())
            InteractionHighlightAuthoring.Check(root);
        SessionState.SetInt(Key, 1);
        EditorApplication.isPlaying = true;
    }

    static void Need(bool v, string why) => InteractionHighlightAuthoring.Need(v, why);

    static void Tick()
    {
        if (EditorApplication.isCompiling || EditorApplication.isUpdating)
            return;
        int phase = SessionState.GetInt(Key, 0);
        try
        {
            if (phase == 1 && EditorApplication.isPlaying)
            {
                var h = UnityEngine.Object.FindObjectsByType<InteractionHighlight>(FindObjectsSortMode.None).FirstOrDefault(x => x.control is Button
                    && x.control.IsInteractable());
                if (!h)
                    return;
                var pointer = new PointerEventData(EventSystem.current) { pointerEnter = h.gameObject };
                var keyboard = new BaseEventData(EventSystem.current);
                var r = (RectTransform)h.transform;
                var size = r.sizeDelta;
                var position = r.anchoredPosition;
                var scale = r.localScale;
                h.OnPointerEnter(pointer);
                Need(h.Visible, "Hover visible");
                h.OnPointerExit(pointer);
                Need(!h.Visible, "Exit clears");
                h.OnSelect(keyboard);
                Need(h.Visible, "Keyboard focus visible");
                h.OnDeselect(keyboard);
                Need(!h.Visible, "Deselect clears");
                h.OnSelect(pointer);
                h.OnPointerExit(pointer);
                Need(!h.Visible, "Mouse click not sticky");
                h.control.interactable = false;
                h.OnPointerEnter(pointer);
                Need(!h.Visible, "Disabled no ring");
                h.control.interactable = true;
                h.control.enabled = false;
                h.OnPointerEnter(pointer);
                Need(!h.Visible, "Disabled component no ring");
                h.control.enabled = true;
                var group = h.gameObject.AddComponent<CanvasGroup>();
                group.interactable = false;
                h.OnPointerEnter(pointer);
                Need(!h.Visible, "CanvasGroup disabled no ring");
                group.interactable = true;
                h.OnPointerEnter(pointer);
                Need(h.Visible, "CanvasGroup reenabled hover");
                UnityEngine.Object.DestroyImmediate(group);
                h.OnPointerEnter(pointer);
                Need(h.Visible, "Reenabled hover visible");
                h.gameObject.SetActive(false);
                Need(!h.Visible, "Hidden clears");
                h.gameObject.SetActive(true);
                Need(!h.Visible, "Reuse clears old hover");
                h.OnPointerEnter(pointer);
                var mesh = new VertexHelper();
                typeof(InteractionFrame).GetMethod(
                    "OnPopulateMesh",
                    System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic,
                    null,
                    new[] { typeof(VertexHelper) },
                    null).Invoke(h.frame, new object[] { mesh });
                Need(mesh.currentVertCount > 0, "Border geometry exists");
                mesh.Dispose();
                Need(
                    !h.frame.raycastTarget
                        && size == r.sizeDelta
                        && position == r.anchoredPosition
                        && scale == r.localScale,
                    "Nonblocking unchanged layout");
                File.WriteAllText(
                    InteractionHighlightAuthoring.Evidence + "runtime-qa.txt",
                    "PASS hover/exit, keyboard/deselect, mouse not sticky, disabled/component/CanvasGroup, reenable/hide/reuse, rendered border geometry, raycast/layout unchanged\n"
                        + DateTime.UtcNow.ToString("o"));
                SessionState.SetInt(Key, 2);
                EditorApplication.isPlaying = false;
            }
            else if (phase == 2 && !EditorApplication.isPlayingOrWillChangePlaymode)
            {
                SessionState.SetInt(Key, 0);
                if (Application.isBatchMode)
                {
                    if (Array.IndexOf(Environment.GetCommandLineArgs(), "-highlightBuild") >= 0)
                        InteractionHighlightBuild.Batch();
                    EditorApplication.Exit(0);
                }
                else
                    Debug.Log("INTERACTION_HIGHLIGHT_QA_PASS");
            }
        }
        catch (Exception e)
        {
            File.WriteAllText(InteractionHighlightAuthoring.Evidence + "qa-error.txt", e.ToString());
            SessionState.SetInt(Key, 0);
            if (Application.isBatchMode)
                EditorApplication.Exit(1);
            else
            {
                EditorApplication.isPlaying = false;
                Debug.LogException(e);
            }
        }
    }
}
