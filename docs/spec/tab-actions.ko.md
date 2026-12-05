# 탭 동작

[English](tab-actions.md)

plugin은 terminal 탭에 동작을 걸고, terminal은 그것을 terminal 위의 버튼으로 보인다. 버튼을 누르면 그 누름이 탭의 status `terminal.actions`에 게시되고, 동작을 가진 plugin이 그 status를 따라가며 반응한다. terminal은 어떤 plugin도 모른다. 다른 plugin의 명령을 부르지 않으며, 동작의 owner를 set이 부른 plugin id와 core가 알리는 plugin 상태만으로 판단한다.

## 명령

- `terminal.action.set {tab, id, label, owner}`는 탭에 동작 `id`를 건다.
  - `tab`은 terminal 탭의 id이며, 그 view의 surface id다. 호출자는 같은 surface를 `command.run`의 `surface`로 부른다([surface 고르기](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#choosing-a-surface)). 답하는 view의 탭이 아닌 `tab`은 `terminal.action.set: tab <tab> is not the tab of this terminal (<id>)`으로 거부된다.
  - `id`는 문자나 숫자로 시작하는 소문자, 숫자, 점, 하이픈 1~64자다. plugin은 자기 id로 id를 시작해서, 두 plugin의 id가 만나지 않게 한다.
  - `label`은 버튼의 글이다. 1~40자이고, 공백만이 아니며, 제어 문자가 없다.
  - `owner`는 동작의 누름을 따라가는 plugin의 id다. `[a-z][a-z0-9-]*` 꼴의 plugin id이며, core 루트를 부르고 plugin을 부르지 않는 `core`는 아니다. 다른 값은 `terminal.action.set requires owner, the id of the plugin that follows the presses`로 거부된다.
  - 탭이 가진 id를 다시 걸면 label과 owner를 바꾸고, 버튼은 제자리에 있다. 탭은 동작을 최대 8개 가진다. 아홉 번째 id의 set은 `terminal.action.set: the tab holds 8 actions, the most it holds`로 거부된다.
  - 결과는 `null`이다.
- `terminal.action.clear {tab, id}`는 동작 `id`를 없앤다. 탭이 가지지 않은 id는 아무것도 바꾸지 않는다. 결과는 `null`이다.
- `terminal.action.run {tab, id}`는 버튼을 누른 것처럼 동작을 누른다. 누름을 `terminal.actions`에 기록하고 그 누름 `{tab, id, owner, seq, at}`로 답한다. 어떤 명령도 부르지 않는다. 탭이 가지지 않은 id는 `terminal.action.run: the tab has no action <id>`로 거부된다.

모든 거부는 명령과 이유를 부르는 오류이며, 어떤 동작도 바꾸지 않고 어떤 누름도 기록하지 않는다.

## Status

`terminal.actions`는 `{actions, presses, sequence}`다.

- `actions`는 탭의 동작을 `{id, label, owner}`로, 각 id의 첫 set 순서로 나열한다.
- `presses`는 마지막 누름 32개를 오래된 것부터 나열한다. 각각 `{tab, id, owner, seq, at}`이며, 누른 동작의 탭, id, owner와 누름의 순번 `seq`, epoch 이후 밀리초인 시각 `at`이다.
- `sequence`는 마지막 누름의 `seq`이며, 첫 누름 전에는 0이다.

순번은 1부터 세고 빈틈이 없다. set, clear, 제거, 누름은 각각 새 값으로 watcher에 한 번 알린다. watch는 여러 값 가운데 가장 새 값만 전할 수 있으므로, owner는 처리한 마지막 `seq`를 기억하고, 나열된 누름 가운데 `seq`가 그보다 큰 것을 목록 순서대로 처리한다. owner가 받는 두 값 사이에 누름이 32개를 넘을 때만 누름을 잃으며, owner는 그 손실을 처리한 마지막 `seq` + 1보다 큰 첫 `seq`로 안다. 나중 set이 owner를 바꾸거나 나중 clear가 없앤 동작의 누름은 그때의 owner로 목록에 남는다.

owner는 status watch의 `surface`에 탭을 불러 그 탭의 status를 따라간다([surface 고르기](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#choosing-a-surface)). owner의 view가 terminal의 status를 따라갈 수 있는지는 core의 규칙이다([view surface](https://github.com/soksak-app/core/blob/main/docs/spec/native-surfaces.md#view-surfaces)).

## 누름

버튼은 노출 binder로 `terminal.action.run`에 묶인다. 그래서 terminal view의 누름이 `terminal.focus`를 실행하듯, 각 누름은 선언된 명령을 실행한다. 실행은 누름을 기록하기만 하므로 owner를 기다리지 않고, 버튼은 바쁜 상태를 가지지 않으며, 빠른 두 누름은 순번이 이어지는 두 누름이다.

### 결정: 누름은 부르지 않고 게시한다

동작이 owner의 명령을 부르고 누름이 그것을 호출할 수도 있으며, 탭 동작의 첫 형태(P254)가 그랬다. 그 호출은 terminal의 view에서 실행되는데, core는 view가 core, 자기 plugin, `dependencies`에 있는 plugin의 명령만 부르게 하므로, 다른 plugin의 버튼은 모두 `command <name> belongs to <owner>, not terminal`로 실패했다. 이를 되게 하려면 terminal이 동작을 거는 모든 plugin을 `dependencies`에 두거나 core가 view에 모든 plugin의 호출을 허락해야 하며, 어느 쪽이든 terminal이 모르는 plugin의 명령을 실행하게 된다.

게시된 누름은 방향을 뒤집는다. terminal은 status 하나를 선언하고 자기 상태 밖의 어떤 것도 바꾸지 않으며, 자기 선언으로 terminal을 아는 owner가 그 status를 따라가 자기 일을 실행한다. 그러면 누름이 무엇을 할지는 owner가 정하고, 그 실패도 owner가 자기 surface에 알린다. 대가는 누름이 답이 있는 호출이 아니라 owner가 관찰할 사실이라는 점이며, 그래서 status는 watch의 합침을 넘어 각 누름을 지키도록 순번을 가진다.

## Owner와 제거

명령의 handler는 호출자를 받지 않으므로, terminal은 어느 plugin이 `terminal.action.set`을 실행했는지 알 수 없다. set이 owner를 부르고, terminal은 그것을 동작을 남기는 plugin으로 가진다.

view는 core status `core.plugins`를 따른다. plugin 상태를 나열한 마지막 값이 owner를 상태 `loaded`로 나열하는 동안 동작은 남는다. 값이 owner를 `disabled`나 `reload` 같은 다른 상태로 나열하거나 나열하지 않으면, 탭은 그 owner의 동작을 없앤다. `error`가 있는 값은 plugin 상태를 나열하지 않으므로 아무것도 바꾸지 않는다. 그런 마지막 값에서 owner가 loaded가 아닌 set은 `terminal.action.set: <owner> is not a loaded plugin`으로 거부된다. 그런 첫 값 전에는 owner를 판단하지 않는다.

동작과 누름은 view 안에 산다. 탭은 그것을 params나 memory에 두지 않는다. view가 끝나면 그 동작과 누름도 끝나고, 다음 view에도 동작을 두려는 plugin은 그것을 다시 건다.

## Element

- 버튼의 막대는 composition의 overlay `actions`이며, 탭 위쪽에서 terminal 위에 놓인 32pt 띠이고 버튼은 오른쪽에 있다. 이름이 `탭 동작`인 `toolbar`이고, 탭에 동작이 없고 session이 도는 동안 숨는다. 보이는 동안 terminal의 영역은 띠 아래에서 시작하므로, 격자의 행이 줄고 막대는 화면의 어느 행도 덮지 않는다.
- 각 버튼은 element 이름 `terminal.action`(`many`)과 id를 가진 `data-action`이 있는 `button` 요소이며, 각 id의 첫 set 순서로 놓인다. 테마의 card 색으로 label을 보이고, 키보드 focus는 accent 색의 테두리를 보인다.
