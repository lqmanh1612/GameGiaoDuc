using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Reflection;
using GameGiaoDuc.KnowledgeDefense;
using GameGiaoDuc.Learning;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

public static class DefenseUpgradeBatch
{
    public const string Evidence = "production/qa/evidence/defense-terrain-vfx/",
        Stage = "Builds/DefenseTerrainVfx_20261125";
    const string Scene = "Assets/_Game/Scenes/KnowledgeDefensePrototype.unity",
        Prefab = "Assets/_Game/Prefabs/UI/Arcade/KnowledgeDefenseUI.prefab";
    static readonly BindingFlags Flags = BindingFlags.NonPublic | BindingFlags.Instance;

    static void Set(object o, string name, object value) => o.GetType().GetField(name, Flags).SetValue(o, value);

    static object Get(object o, string name) => o.GetType().GetField(name, Flags).GetValue(o);

    static void Call(object o, string name) => o.GetType().GetMethod(name, Flags).Invoke(o, null);

    static DefenseContent Content() => JsonUtility.FromJson<DefenseContent>(
        File.ReadAllText("Assets/_Game/Resources/KnowledgeDefenseV2.json"));

    static void Require(bool value, string reason)
    {
        if (!value)
            throw new Exception(reason);
    }

    public static void AuthorAndCheck()
    {
        Directory.CreateDirectory(Evidence);
        string backup = Evidence + "backups";
        Directory.CreateDirectory(backup);
        foreach (string file in new[] { Scene, Prefab })
        {
            string dest = backup + "/" + Path.GetFileName(file);
            if (!File.Exists(dest))
                File.Copy(file, dest);
        }
        AssetDatabase.Refresh();
        var sprites = new List<Sprite>();
        foreach (string name in new[] { "Meadow", "Desert", "Crystal", "Towers", "Terrain" })
        {
            string p = "Assets/_Game/Art/DefenseV2/" + name + ".png";
            var imp = (TextureImporter)AssetImporter.GetAtPath(p);
            imp.textureType = TextureImporterType.Sprite;
            imp.spriteImportMode = SpriteImportMode.Single;
            imp.alphaIsTransparency = true;
            imp.maxTextureSize = 2048;
            imp.mipmapEnabled = false;
            imp.textureCompression = TextureImporterCompression.Compressed;
            imp.SaveAndReimport();
            if (name != "Towers" && name != "Terrain")
                sprites.Add(AssetDatabase.LoadAssetAtPath<Sprite>(p));
        }
        var tex = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/_Game/Art/DefenseV2/Towers.png");
        var portraits = new Sprite[6];
        for (int i = 0; i < 6; i++)
        {
            string path = "Assets/_Game/Art/DefenseV2/Tower_" + i + ".asset";
            var sprite = AssetDatabase.LoadAssetAtPath<Sprite>(path);
            if (!sprite)
            {
                sprite = Sprite.Create(
                    tex,
                    new Rect((i % 3) * tex.width / 3f, (1 - i / 3) * tex.height / 2f, tex.width / 3f, tex.height / 2f),
                    new Vector2(.5f, .5f),
                    100);
                sprite.name = Content().towers[i].id;
                AssetDatabase.CreateAsset(sprite, path);
            }
            portraits[i] = sprite;
        }
        var terrainTexture = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/_Game/Art/DefenseV2/Terrain.png");
        var terrainSprites = new Sprite[6];
        for (int i = 0; i < 6; i++)
        {
            string path = "Assets/_Game/Art/DefenseV2/Terrain_" + i + ".asset";
            var sprite = AssetDatabase.LoadAssetAtPath<Sprite>(path);
            if (!sprite)
            {
                sprite = Sprite.Create(
                    terrainTexture,
                    new Rect(
                        i % 3 * terrainTexture.width / 3f,
                        (1 - i / 3) * terrainTexture.height / 2f,
                        terrainTexture.width / 3f,
                        terrainTexture.height / 2f),
                    new Vector2(.5f, .5f),
                    100);
                AssetDatabase.CreateAsset(sprite, path);
            }
            terrainSprites[i] = sprite;
        }
        EditorSceneManager.OpenScene(Scene);
        var screen = UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>();
        Require(screen, "Missing KD scene screen");
        // Only this scene UI instance is rebuilt for the explicitly requested redesign;
        // retain prefab path/meta GUID and private pre-change scene/prefab copies.
        if (screen.authored)
            UnityEngine.Object.DestroyImmediate(screen.authored.gameObject);
        var go = new GameObject("Knowledge Defense UI", typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
        go.transform.SetParent(screen.transform, false);
        go.GetComponent<Canvas>().renderMode = RenderMode.ScreenSpaceOverlay;
        var scaler = go.GetComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(1600, 900);
        scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.Expand;
        var layout = go.AddComponent<AuthoredUiLayout>();
        layout.authoring = true;
        layout.root = UiKit.Rect("Game", go.transform, 0, 0, 1600, 900);
        layout.root.anchorMin = layout.root.anchorMax = layout.root.pivot = new Vector2(.5f, .5f);
        layout.root.anchoredPosition = Vector2.zero;
        screen.authored = layout;
        screen.sample = AssetDatabase.LoadAssetAtPath<TextAsset>("Assets/_Game/Resources/KnowledgeDefenseV2.json");
        screen.mapArt = sprites.ToArray();
        screen.towerArt = portraits;
        screen.terrainArt = terrainSprites;
        var data = Content();
        data.questions[0].choices = new[] { "A", "B", "C", "D" };
        Set(screen, "content", data);
        Set(screen, "run", new DefenseRun(data));
        Set(screen, "root", layout.root);
        layout.BeginPass();
        Call(screen, "DrawShell");
        // Keep range/effect artwork inside the authored battlefield, including large upgrades.
        ((RectTransform)Get(screen, "map")).gameObject.AddComponent<RectMask2D>();
        foreach (string key in Enum.GetNames(typeof(DefensePhase)).Concat(new[] { "Loading", "Error" }))
        {
            bool welcome = key == "Welcome";
            var panel = new GameObject(
                key + " screen",
                typeof(RectTransform),
                typeof(Image)).GetComponent<RectTransform>();
            panel.SetParent(layout.root, false);
            panel.anchorMin = panel.anchorMax = panel.pivot = new Vector2(0, 1);
            panel.anchoredPosition = new Vector2(welcome ? 34 : 1154, -133);
            panel.sizeDelta = new Vector2(welcome ? 1532 : 426, 700);
            panel.GetComponent<Image>().color = Color.white;
            panel.GetComponent<Image>().sprite = screen.theme.rounded;
            panel.GetComponent<Image>().type = Image.Type.Sliced;
            layout.screens.Add(new AuthoredUiLayout.Screen { key = key, panel = panel });
            if (key == "Loading" || key == "Error")
            {
                Set(screen, "controls", layout.Show(key));
                screen.GetType()
                    .GetMethod("Heading", Flags)
                    .Invoke(
                        screen,
                        new object[] {
                            key == "Loading" ? "Đang mở bộ câu hỏi" : "Chưa mở được bộ",
                            "Hãy thử lại hoặc quay về bộ."
                            });
                if (key == "Error")
                    screen.GetType().GetMethod("Primary", Flags).Invoke(screen, new object[] { "Thử lại", null });
                continue;
            }
            var run = new DefenseRun(data);
            Set(screen, "run", run);
            typeof(DefenseRun).GetProperty("Phase").SetValue(run, Enum.Parse(typeof(DefensePhase), key));
            if (key == "Feedback")
                typeof(DefenseRun).GetProperty("Answered").SetValue(run, 1);
            Call(screen, "Show");
            if (key == "Build")
            {
                for (int i = 0; i < data.towers.Length; i++)
                {
                    Set(screen, "selectedType", i);
                    Set(screen, "selectedPad", -1);
                    Call(screen, "Show");
                }
                run.Place(0, 0);
                Set(screen, "selectedPad", 0);
                Call(screen, "Show");
                run.AtPad(0).Rank = 3;
                Call(screen, "Show");
            }
        }
        Set(screen, "selectedPad", -1);
        Set(screen, "run", new DefenseRun(data));
        Call(screen, "Show");
        layout.authoring = false;
        EditorUtility.SetDirty(screen);
        layout.authoring = true;
        var examples = new GameObject("VFX Preview Examples — not gameplay", typeof(RectTransform));
        examples.transform.SetParent(layout.root, false);
        for (int i = 0; i < 6; i++)
        {
            var rect = UiKit.Rect(
                "Preview — " + data.towers[i].label,
                examples.transform,
                i % 3 * 330,
                i / 3 * 160,
                300,
                140);
            var graphic = rect.gameObject.AddComponent<DefenseVfxGraphic>();
            graphic.family = i;
            graphic.preview = true;
            graphic.from = new Vector2(40, 80);
            graphic.to = new Vector2(230, 80);
            graphic.raycastTarget = false;
        }
        examples.SetActive(false);
        layout.authoring = false;
        PrefabUtility.SaveAsPrefabAssetAndConnect(go, Prefab, InteractionMode.AutomatedAction);
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene());
        AssetDatabase.SaveAssets();
        int count = layout.GetComponentsInChildren<RectTransform>(true).Length;
        // Rebind every phase with authoring disabled: missing slot throws instead of creating hidden runtime UI.
        foreach (string key in Enum.GetNames(typeof(DefensePhase)))
        {
            var r = new DefenseRun(data);
            Set(screen, "run", r);
            typeof(DefenseRun).GetProperty("Phase").SetValue(r, Enum.Parse(typeof(DefensePhase), key));
            if (key == "Feedback")
                typeof(DefenseRun).GetProperty("Answered").SetValue(r, 1);
            Call(screen, "Show");
        }
        Require(count == layout.GetComponentsInChildren<RectTransform>(true).Length, "Runtime created static UI");
        Set(screen, "run", new DefenseRun(data));
        Call(screen, "Show");
        File.WriteAllText(
            Evidence + "authoring.txt",
            "PASS authored all phases; stable nodes=" + count + "; map/tower portraits and pooled effects present\n");
        RulesAndBalance();
        Debug.Log("DEFENSE_V2_AUTHORING_PASS");
    }

    static void AnswerThree(DefenseRun run)
    {
        for (int i = 0; i < 3; i++)
        {
            run.Answer(run.Question.answer);
            run.Continue();
        }
    }

    static DefenseRun Trial(
        DefenseContent data,
        int map,
        int difficulty,
        int seed,
        bool weak,
        List<string> plan = null,
        bool unique = false)
    {
        var random = new System.Random(seed);
        var r = new DefenseRun(data, map, difficulty);
        r.Begin();
        while (r.Phase == DefensePhase.Quiz)
        {
            AnswerThree(r);
            if (!weak)
            {
                for (int action = 0; action < 12; action++)
                {
                    float best = 0;
                    int bestPad = -1, bestType = -1;
                    DefenseRun.Tower upgrade = null;
                    for (int p = 0; p < r.PadPoints.Length; p++)
                    {
                        var t = r.AtPad(p);
                        if (t != null)
                        {
                            if ((!unique || r.Towers.Count >= 6) && t.Rank < 3 && r.Coins >= r.UpgradePrice(t))
                            {
                                float v = Coverage(
                                    r,
                                    t.Pad,
                                    r.Range(t)
                                        + 18) * r.Damage(t) * .55f / r.Content.towers[t.Type].interval / r.UpgradePrice(t) * (float)(.65
                                            + random.NextDouble() * .7);
                                if (v > best)
                                {
                                    best = v;
                                    upgrade = t;
                                    bestPad = -1;
                                }
                            }
                            continue;
                        }
                        for (int type = 0; type < data.towers.Length; type++)
                        {
                            var rule = data.towers[type];
                            if (r.Coins < rule.cost
                                || (unique && r.Towers.Count < 6 && r.Towers.Any(existing => existing.Type == type)))
                                continue;
                            float dps = rule.damage / rule.interval + (rule.burnDamage > 0 ? rule.burnDamage : 0);
                            if (rule.radius > 0)
                                dps *= 2.0f;
                            if (rule.maxTargets > 1)
                                dps *= 1.8f;
                            if (rule.slowFactor < 1)
                                dps *= r.Towers.Count == 0 ? 1 : 3.4f;
                            float value = Coverage(
                                r,
                                p,
                                rule.range) * dps / rule.cost * (float)(.5 + random.NextDouble());
                            if (value > best)
                            {
                                best = value;
                                bestPad = p;
                                bestType = type;
                                upgrade = null;
                            }
                        }
                    }
                    if (upgrade != null)
                    {
                        r.Upgrade(upgrade.Pad);
                        plan?.Add("wave" + r.WaveNumber + " upgrade pad" + upgrade.Pad);
                    }
                    else if (bestPad >= 0)
                    {
                        r.Place(bestPad, bestType);
                        plan?.Add("wave" + r.WaveNumber + " " + data.towers[bestType].id + " pad" + bestPad);
                    }
                    else
                        break;
                }
            }
            r.BeginWave();
            for (int ticks = 0; ticks < 6000 && r.Phase == DefensePhase.Wave; ticks++)
                r.Tick();
            Require(r.Phase != DefensePhase.Wave, "Wave did not terminate");
        }
        return r;
    }

    static float Coverage(DefenseRun r, int pad, float radius)
    {
        float score = 0, total = 0;
        for (int i = 1; i < r.RoutePoints.Length; i++)
            total += Vector2.Distance(r.RoutePoints[i - 1], r.RoutePoints[i]);
        for (float d = 0; d < total; d += 20)
            if ((r.Position(d) - r.PadPoints[pad]).sqrMagnitude <= radius * radius)
                score++;
        return score;
    }

    public static void RulesAndBalance()
    {
        Directory.CreateDirectory(Evidence);
        var data = Content();
        data.maps = new[] { new DefenseMap {
            id = "fixture",
            route = DefenseRun.Route,
            pads = DefenseRun.Pads,
            healthFactor = 1
            } };
        var r = new DefenseRun(data);
        r.Begin();
        r.Answer(r.Question.answer);
        int money = r.Coins;
        r.Answer(0);
        Require(r.Coins == money && r.Answered == 1, "Duplicate coin reward");
        r.Continue();
        for (int i = 0; i < 2; i++)
        {
            r.Answer(r.Question.answer);
            r.Continue();
        }
        int before = r.Coins;
        Require(r.Place(0, 0) && !r.Place(0, 0), "Pad/coin guards");
        Require(r.Upgrade(0), "Upgrade");
        var tower = r.AtPad(0);
        Require(r.SellPrice(tower) < tower.Invested && r.Sell(0) && r.Coins < before, "Sell exploit");
        foreach (int type in new[] { 2, 3, 5 })
        {
            r = new DefenseRun(data);
            r.Begin();
            AnswerThree(r);
            Require(r.Place(0, type), "Effect tower affordability");
            r.BeginWave();
            var list = (List<DefenseRun.Enemy>)Get(r, "enemies");
            var a = new DefenseRun.Enemy { Health = 100, MaxHealth = 100, Distance = 200 };
            var b = new DefenseRun.Enemy { Health = 100, MaxHealth = 100, Distance = 215 };
            list.Add(a);
            list.Add(b);
            r.Tick();
            Require(a.Health < 100 && b.Health < 100, "Area/chain did not hit distinct nearby enemies type" + type);
            if (type == 3)
                Require(Math.Abs(a.Health - b.Health) > 1, "Chain falloff missing");
        }
        // Status expiry is checked without further hits, not inferred from an icon.
        foreach (int type in new[] { 1, 5 })
        {
            r = new DefenseRun(data);
            r.Begin();
            AnswerThree(r);
            r.Place(0, type);
            r.BeginWave();
            var list = (List<DefenseRun.Enemy>)Get(r, "enemies");
            var e = new DefenseRun.Enemy { Health = 10000, MaxHealth = 10000, Distance = 200 };
            list.Add(e);
            r.Tick();
            ((List<DefenseRun.Tower>)Get(r, "towers")).Clear();
            for (int i = 0; i < 90; i++)
                r.Tick();
            float hp = e.Health, position = e.Distance;
            for (int i = 0; i < 30; i++)
                r.Tick();
            Require(Math.Abs(e.Health - hp) < .01f, "Burn persisted past expiry");
            Require(Math.Abs(e.Distance - position - data.waves[0].speed) < .1f, "Slow persisted past expiry");
        }
        r = new DefenseRun(data);
        r.Begin();
        AnswerThree(r);
        r.Place(0, 3);
        r.BeginWave();
        var clustered = (List<DefenseRun.Enemy>)Get(r, "enemies");
        for (int i = 0; i < 4; i++)
            clustered.Add(new DefenseRun.Enemy { Health = 1000, MaxHealth = 1000, Distance = 200 + i * 15 });
        var far = new DefenseRun.Enemy { Health = 1000, MaxHealth = 1000, Distance = 800 };
        clustered.Add(far);
        r.Tick();
        Require(
            clustered.Take(4).Count(e => e.Health < 1000) == 3 && far.Health == 1000,
            "Chain count/range violation");
        int lockedCoins = r.Coins;
        Require(!r.Place(1, 0) && !r.Upgrade(0) && !r.Sell(0) && r.Coins == lockedCoins, "Wave purchase guard");
        data = Content();
        foreach (var map in data.maps)
        {
            Require(map.pads.Length == 18 && map.route.Length >= 18, "Expanded map missing geometry");
            foreach (var p in map.pads)
            {
                Require(p.x >= 27 && p.y >= 27 && p.x <= 1063 && p.y <= 543, "Pad outside battlefield");
                for (int j = 1; j < map.route.Length; j++)
                {
                    var a = map.route[j - 1];
                    var delta = map.route[j] - a;
                    var closest = a + delta * Mathf.Clamp01(Vector2.Dot(p - a, delta) / delta.sqrMagnitude);
                    Require(Vector2.Distance(p, closest) >= 45, "Pad obstructs road");
                }
            }
            var high = new DefenseRun(data, Array.IndexOf(data.maps, map));
            high.Begin();
            AnswerThree(high);
            high.Place(map.vantagePads[0], 0);
            Require(
                Math.Abs(high.Range(high.Towers[0]) - data.towers[0].range - 20) < .01,
                "High ground range mismatch");
        }
        var rows = new List<string>();
        for (int m = 0; m < data.maps.Length; m++)
            for (int d = 0; d < data.difficulties.Length; d++)
            {
                DefenseRun win = null;
                int seed = 0;
                List<string> plan = null;
                for (; seed < 120; seed++)
                {
                    plan = new List<string>();
                    var candidate = Trial(data, m, d, seed, false, plan);
                    if (candidate.Phase == DefensePhase.Won)
                    {
                        win = candidate;
                        break;
                    }
                }
                var weak = Trial(data, m, d, 0, true);
                Require(
                    weak.Phase == DefensePhase.Lost && weak.Correct == weak.Answered,
                    "Correct answers alone should not ensure victory");
                rows.Add(
                    data.maps[m].id
                        + "/"
                        + data.difficulties[d].id
                        + " smart="
                        + (win == null
                            ? "NO_WIN"
                            : "WON health=" + win.Health + " correct=" + win.Correct + " seed=" + seed)
                        + " empty=LOST correct="
                        + weak.Correct
                        + "/"
                        + weak.Answered
                        + " plan="
                        + string.Join(";", plan));
            }
        File.WriteAllLines(Evidence + "balance.txt", rows);
        Require(
            rows.All(x => !x.Contains("NO_WIN")),
            "Some map/difficulty has no affordable winning plan; inspect balance.txt");
        DefenseRun all = null;
        List<string> allPlan = null;
        for (int seed = 0; seed < 120; seed++)
        {
            allPlan = new List<string>();
            var candidate = Trial(data, 0, 0, seed, false, allPlan, true);
            if (candidate.Phase == DefensePhase.Won && candidate.Towers.Select(t => t.Type).Distinct().Count() == 6)
            {
                all = candidate;
                break;
            }
        }
        Require(all != null, "No affordable six-role showcase win");
        File.WriteAllText(
            Evidence + "all-roles-plan.txt",
            "meadow/relaxed smart=WON plan=" + string.Join(";", allPlan));
        File.WriteAllText(
            Evidence + "rules.txt",
            "PASS reward idempotence, pad guards, upgrades/refund, splash/chain/burn distinct hits, status expiry, chain count/range, wave purchase guard; all9 scenarios smart win/empty lose\n");
    }

    public static void VfxMeshChecks()
    {
        var graphic = UnityEngine.Object.FindFirstObjectByType<KnowledgeDefenseScreen>().authored.GetComponentsInChildren<DefenseVfxGraphic>(true)
            .First(g => g.transform.parent.name == "Battlefield");
        Require(graphic.GetComponent<CanvasRenderer>(), "Missing authored VFX renderer");
        var method = typeof(DefenseVfxGraphic).GetMethod(
            "OnPopulateMesh",
            Flags,
            null,
            new[] { typeof(VertexHelper) },
            null);
        for (int type = 0; type < 6; type++)
            foreach (float progress in new[] { .3f, .85f })
            {
                graphic.family = type;
                graphic.preview = true;
                graphic.previewProgress = progress;
                graphic.area = false;
                graphic.status = false;
                using (var mesh = new VertexHelper())
                {
                    method.Invoke(graphic, new object[] { mesh });
                    Require(mesh.currentVertCount > 0, "Missing projectile/impact mesh" + type);
                }
            }
        graphic.area = true;
        graphic.previewProgress = .8f;
        using (var mesh = new VertexHelper())
        {
            method.Invoke(graphic, new object[] { mesh });
            Require(mesh.currentVertCount > 0, "Missing splash mesh");
        }
        graphic.Status(true, true);
        using (var mesh = new VertexHelper())
        {
            method.Invoke(graphic, new object[] { mesh });
            Require(mesh.currentVertCount > 0, "Missing status cues");
        }
        graphic.preview = false;
        graphic.status = false;
        graphic.gameObject.SetActive(false);
        File.WriteAllText(
            Evidence + "vfx-mesh.txt",
            "PASS six families flight/impact, area ring, slow/burn cue geometry; authored pool, no runtime object creation\n");
    }

    public static void AuthorVerifyAndBuild()
    {
        AuthorAndCheck();
        HierarchyAuthoring.CheckArcade();
        VfxMeshChecks();
        WebGL();
    }

    public static void VerifyAndBuild()
    {
        RulesAndBalance();
        WebGL();
    }

    public static void WebGL()
    {
        var template = PlayerSettings.WebGL.template;
        var compression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            PlayerSettings.WebGL.template = "PROJECT:KnowledgeDefense";
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { Scene },
                target = BuildTarget.WebGL,
                locationPathName = Stage,
                options = BuildOptions.None
            });
            File.WriteAllText(
                Evidence + "webgl-build.txt",
                report.summary.result
                    + " errors="
                    + report.summary.totalErrors
                    + " bytes="
                    + report.summary.totalSize
                    + "\n");
            Require(
                report.summary.result == BuildResult.Succeeded && report.summary.totalErrors == 0,
                "Defense WebGL build failed");
        }
        finally
        {
            PlayerSettings.WebGL.template = template;
            PlayerSettings.WebGL.compressionFormat = compression;
            AssetDatabase.SaveAssets();
        }
    }
}
