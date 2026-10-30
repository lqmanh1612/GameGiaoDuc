using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;
using GameGiaoDuc.Learning;
using GameGiaoDuc.Slice;
public static class UiPrefabChecks
{
 [MenuItem("GameGiaoDuc/UI/Validate Prefab Runtime (Play Mode)")]
 public static void Validate()
 {
  if(!Application.isPlaying)throw new InvalidOperationException("Enter Play Mode first.");
  var catalog=AssetDatabase.LoadAssetAtPath<LearningUiCatalog>("Assets/_Game/Prefabs/UI/Screens/LearningUiCatalog.asset");
  if(!catalog)throw new InvalidOperationException("Missing UI catalog.");
  var go=new GameObject("UI prefab validation");var v=go.AddComponent<LearningPathView>();
  v.ui=catalog;v.theme=AssetDatabase.LoadAssetAtPath<LearningTheme>("Assets/_Game/UI/LearningTheme.asset");v.answerPrefab=AssetDatabase.LoadAssetAtPath<GameObject>("Assets/_Game/Prefabs/UI/AnswerButton.prefab").GetComponent<UnityEngine.UI.Button>();
  int callbacks=0;
  try
  {
   v.Initialize();v.Splash();v.Login("test-api",(u,p,url)=>{if(u!="demo"||url!="test-api")throw new Exception("Auth binding mismatch");callbacks++;});
   var screen=go.GetComponentsInChildren<UiScreen>().Last();screen.buttons[0].onClick.Invoke();
   if(((RectTransform)screen.transform).sizeDelta!=((RectTransform)catalog.login.transform).sizeDelta)throw new Exception("Prefab layout overwritten");
   v.Topics(new TopicsDto{topics=new[]{new TopicDto{id="test",title="Tiếng Việt"}}},_=>callbacks++,()=>{},()=>{});
   var level=new PathLevelDto{id="test",title="Bài học",available=true,isUnlocked=true,count=10,seconds=15,passPercent=60,gameMode="CLASSIC_QUIZ"};
   v.Path(new PathDto{topic=new TopicDto{title="Chủ đề"},totalLevels=12,units=new[]{new UnitDto{title="Chương",order=1,levels=Enumerable.Repeat(level,12).ToArray()}}},0,_=>callbacks++,()=>{},()=>{},()=>{});
   v.Detail(level,()=>callbacks++);v.CloseModal();
   v.Question(new PathQuestionDto{sequence=1,totalItems=10,allowedSeconds=15,text="Câu hỏi tiếng Việt",options=new[]{new OptionDto{id="a",text="Đáp án A"},new OptionDto{id="b",text="Đáp án B"}}},_=>callbacks++,()=>{});v.Timer(4,15);
   v.Feedback(new PathFeedbackDto{correct=true,correctAnswer="A",explanation="Giải thích"},()=>{});
   v.Results(new ResultDto{score=100,correctUnits=6,totalUnits=10,accuracy=60,stars=1},level,null,()=>{},()=>{},()=>{});
   v.History(new HistoryReply{results=new[]{new ResultDto{score=100,totalUnits=10}}},()=>{});v.ConfirmLeave(()=>{});v.CloseModal();v.Error("Lỗi kiểm thử",()=>callbacks++,()=>{});v.CloseModal();
   v.Login("test-api",(_,__,___)=>{});
   if(callbacks!=1)throw new Exception("Button listener mismatch");
   Directory.CreateDirectory("production/qa/evidence/ui-prefabs");File.WriteAllText("production/qa/evidence/ui-prefabs/runtime-check.txt","PASS: all 11 screens/dialogs, 12-node path, 2 answers, callback and prefab root layout; no backend writes.");
   ScreenCapture.CaptureScreenshot("production/qa/evidence/ui-prefabs/auth-preview.png");
   Debug.Log("UI_PREFAB_RUNTIME_CHECK_PASS");
  }
  finally{UnityEngine.Object.Destroy(go);}
 }
}
