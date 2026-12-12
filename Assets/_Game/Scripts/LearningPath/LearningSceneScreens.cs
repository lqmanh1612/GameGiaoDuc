using System;
using System.Collections.Generic;
using UnityEngine;

namespace GameGiaoDuc.Learning
{
    public sealed class LearningSceneScreens : MonoBehaviour
    {
        [Serializable]
        public sealed class Binding
        {
            public string key;
            public UiScreen template, instance;
        }

        public List<Binding> bindings = new List<Binding>();

        public UiScreen Get(string key, UiScreen template)
        {
            var binding = bindings.Find(b => b.key == key && b.template == template);
            if (binding == null || !binding.instance)
                throw new InvalidOperationException(
                    "Missing scene screen "
                        + key
                        + " / "
                        + template.name
                        + ". Run Hierarchy authoring setup in Editor.");
            return binding.instance;
        }
    }
}
