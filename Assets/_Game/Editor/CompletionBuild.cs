// Rebuild the existing clients without regenerating authored scenes or prefabs.
public static class CompletionBuild
{
    public static void Batch()
    {
        LearningPathBuild.BatchWindows();
        LearningPathBuild.BatchPracticeEntryWebGL();
        PracticeWebGlBuild.Build();
    }
}
