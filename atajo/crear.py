"""Construye el atajo sin credenciales. Uso del mantenedor en macOS."""
import pathlib
import plistlib
import subprocess
import tempfile
import uuid

actions = []
def uid():
    return str(uuid.uuid4()).upper()

def action(name, **params):
    output = uid()
    actions.append(dict(WFWorkflowActionIdentifier="is.workflow.actions." + name,
                        WFWorkflowActionParameters=dict(params, UUID=output)))
    return {"Type": "ActionOutput", "OutputUUID": output}

def text(*parts):
    string = ""
    refs = {}
    for part in parts:
        if isinstance(part, dict):
            refs["{%d, 1}" % len(string)] = part
            string += "\ufffc"
        else:
            string += part
    return {"WFSerializationType": "WFTextTokenString", "Value": {"string": string, "attachmentsByRange": refs}}

def token(ref):
    return {"WFSerializationType": "WFTextTokenAttachment", "Value": ref}

def var(name):
    return {"Type": "Variable", "VariableName": name}

def assign(name, ref):
    action("setvariable", WFVariableName=name, WFInput=token(ref))

def dictionary(pairs):
    return {"Value": {"WFDictionaryFieldValueItems": [
        {"WFItemType": 0, "WFKey": text(k), "WFValue": v} for k, v in pairs
    ]}, "WFSerializationType": "WFDictionaryFieldValue"}

url = action("gettext", WFTextActionText="https://tu-instancia.workers.dev")
secret = action("gettext", WFTextActionText="")
assign("Pregunta", action("gettext", WFTextActionText="¿Qué necesitas?"))
assign("Anterior", action("gettext", WFTextActionText=""))
group = uid()
action("repeat.count", GroupingIdentifier=group, WFControlFlowMode=0, WFRepeatCount=4)
instruction = action("ask", WFAskActionPrompt=text(var("Pregunta")), WFInputType="Text")
first = action("number.random", WFRandomNumberMinimum=10000000, WFRandomNumberMaximum=99999999)
second = action("number.random", WFRandomNumberMinimum=10000000, WFRandomNumberMaximum=99999999)
endpoint = action("url", WFURLActionURL=text(url, "/v1/commands"))
result = action("downloadurl", WFInput=token(endpoint), WFURL=token(endpoint), WFHTTPMethod="POST",
                WFHTTPHeaders=dictionary([("Authorization", text("Bearer ", secret))]),
                WFHTTPBodyType="JSON", WFJSONValues=dictionary([
                    ("text", text(instruction)), ("request_id", text("siri-", first, "-", second)),
                    ("reply_to", text(var("Anterior")))]))
def get(key):
    return action("getvalueforkey", WFInput=token(result), WFDictionaryKey=key, WFGetDictionaryValueType="Value")
speech = get("speech")
status = action("gettext", WFTextActionText=text(get("status")))
branch = uid()
action("conditional", WFInput={"Type": "Variable", "Variable": token(status)}, WFCondition=4, WFConditionalActionString="clarification",
       GroupingIdentifier=branch, WFControlFlowMode=0)
assign("Pregunta", speech)
assign("Anterior", get("reply_to"))
action("conditional", GroupingIdentifier=branch, WFControlFlowMode=1)
action("speaktext", WFText=text(speech), WFSpeakTextWait=True)
action("exit")
action("conditional", GroupingIdentifier=branch, WFControlFlowMode=2)
action("repeat.count", GroupingIdentifier=group, WFControlFlowMode=2)
action("speaktext", WFText="Repite la petición en una frase más concreta.")

installation = [
    dict(ActionIndex=i, ParameterKey="WFTextActionText", Category="Parameter", Text=prompt, DefaultValue="")
    for i, prompt in enumerate(["Pega la dirección completa de Jarvis: empieza por https:// y termina en .workers.dev", "Pega la contraseña de Jarvis que guardaste como ASSISTANT_TOKEN"])
]
workflow = dict(WFWorkflowClientVersion="3030.0.4", WFWorkflowMinimumClientVersion=900,
                WFWorkflowIcon=dict(WFWorkflowIconStartColor=4282601983, WFWorkflowIconGlyphNumber=61440),
                WFWorkflowTypes=["WatchKit"], WFWorkflowInputContentItemClasses=[],
                WFWorkflowImportQuestions=installation, WFWorkflowActions=actions)
if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        source = pathlib.Path(tmp) / "Jarvis.shortcut"
        source.write_bytes(plistlib.dumps(workflow))
        subprocess.run(["shortcuts", "sign", "--mode", "anyone", "--input", str(source),
                        "--output", str(pathlib.Path(__file__).with_name("Jarvis.shortcut"))], check=True)
