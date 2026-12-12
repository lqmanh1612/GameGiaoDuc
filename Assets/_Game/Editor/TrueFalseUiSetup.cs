using System;
using UnityEngine;
using UnityEditor;
using GameGiaoDuc.Learning;

public static class TrueFalseUiSetup
{
    [MenuItem("GameGiaoDuc/UI/Prepare TrueFalse Prefab")]
    public static void Prepare()
    {
        if (Application.isPlaying)
            throw new InvalidOperationException("Stop Play Mode first.");
        const string path = "Assets/_Game/Prefabs/UI/Screens/TrueFalseScreen.prefab";
        var catalog = AssetDatabase.LoadAssetAtPath<LearningUiCatalog>(
            "Assets/_Game/Prefabs/UI/Screens/LearningUiCatalog.asset");
        if (!catalog || !catalog.question)
            throw new InvalidOperationException("Existing quiz catalog is required.");
        var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(path);
        if (!prefab)
        {
            var instance = UnityEngine.Object.Instantiate(catalog.question.gameObject);
            instance.name = "TrueFalseScreen";
            try
            {
                prefab = PrefabUtility.SaveAsPrefabAsset(instance, path);
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(instance);
            }
        }
        catalog.trueFalse = prefab.GetComponent<UiScreen>();
        EditorUtility.SetDirty(catalog);
        AssetDatabase.SaveAssets();
        Debug.Log("TF_PREFAB_READY existing authored prefab preserved");
    }
}
