# 탭 동작

[English](tab-actions.md)

plugin은 terminal 탭에 동작을 걸고, terminal은 그것을 terminal 위의 버튼으로 보인다. 버튼을 누르면 동작이 부르는 노출 명령이 동작의 params와 탭으로 실행된다. terminal은 어떤 plugin도 모른다. terminal은 명령의 이름을 가지고, view의 명령 호출로 그것을 실행하며, 동작의 owner를 그 이름의 owner와 core가 알리는 plugin 상태만으로 판단한다.

## 명령

- `terminal.action.set {tab, id, label, command, params?}`는 탭에 동작 `id`를 건다.
  - `tab`은 terminal 탭의 id이며, 그 view의 surface id다. 호출자는 같은 surface를 `command.run`의 `surface`로 부른다([surface 고르기](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#choosing-a-surface)). 답하는 view의 탭이 아닌 `tab`은 `terminal.action.set: tab <tab> is not the tab of this terminal (<id>)`으로 거부된다.
  - `id`는 문자나 숫자로 시작하는 소문자, 숫자, 점, 하이픈 1~64자다. plugin은 자기 id로 id를 시작해서, 두 plugin의 id가 만나지 않게 한다.
  - `label`은 버튼의 글이다. 1~40자이고, 공백만이 아니며, 제어 문자가 없다.
  - `command`는 노출 명령의 이름 `<owner>.<name>`이다. owner `tab`과 `runtime`은 명령이 아니라 view 호출을 부르므로 거부된다.
  - `params`는 객체이며, 없으면 빈 객체다. 실행이 탭을 더하므로 `tab`을 부르지 않는다.
  - 탭이 가진 id를 다시 걸면 label, command, params를 바꾸고, 버튼은 제자리에 있다. 탭은 동작을 최대 8개 가진다. 아홉 번째 id의 set은 `terminal.action.set: the tab holds 8 actions, the most it holds`로 거부된다.
  - 결과는 `null`이다.
- `terminal.action.clear {tab, id}`는 동작 `id`를 없앤다. 탭이 가지지 않은 id는 아무것도 바꾸지 않는다. 결과는 `null`이다.
- `terminal.action.run {tab, id}`는 버튼을 누른 것처럼 동작을 실행한다. `command`를 `{...params, tab}`으로 실행하고, 그 명령이 답한 뒤 `null`로 답한다. 동작이 실행되는 동안 버튼은 비활성이고 `aria-busy="true"`를 가지며, 그 동작의 두 번째 실행은 `terminal.action.run: the action <id> is running`으로 거부된다. 탭이 가지지 않은 id는 `terminal.action.run: the tab has no action <id>`로 거부된다.

모든 거부는 명령과 이유를 부르는 오류이며, 어떤 동작도 바꾸지 않는다.

## 실행

버튼은 노출 binder로 `terminal.action.run`에 묶인다. 그래서 terminal view의 누름이 `terminal.focus`를 실행하듯, 각 누름은 선언된 명령을 실행한다. 실행은 view 호출로 명령을 이름으로 부른다([view 호출](https://github.com/soksak-app/core/blob/main/docs/spec/native-surfaces.md#view-surfaces)). 그래서 view가 그것을 실행할 수 있는지는 core가 이름의 owner로 정한다. core 명령, terminal의 명령, terminal이 `dependencies`에 둔 plugin의 선언된 명령은 실행되고, 다른 owner는 core가 `command <name> belongs to <owner>, not terminal`로 거부한다. 명령의 실패는 core의 거부를 포함해 실행의 오류 `terminal.action <id>: <command>: <reason>`이며, `terminal.session`이 입력 실패를 보이듯 terminal은 그것을 오류 표시에 보인다. 동작의 다음 실행이 성공하면 그 오류는 사라진다.

## Owner와 제거

동작의 owner는 그 `command`의 owner, 곧 이름의 첫 점 앞부분이다. 명령의 handler는 호출자를 받지 않으므로, 명령의 이름이 terminal이 알 수 있는 유일한 owner이며, owner는 버튼이 명령을 실행하는 plugin이다.

view는 core status `core.plugins`를 따른다. plugin 상태를 나열한 마지막 값이 owner를 상태 `loaded`로 나열하는 동안 동작은 남는다. core는 늘 있다. 값이 owner를 `disabled`나 `reload` 같은 다른 상태로 나열하거나 나열하지 않으면, 탭은 그 owner의 동작을 없앤다. `error`가 있는 값은 plugin 상태를 나열하지 않으므로 아무것도 바꾸지 않는다. 그런 마지막 값에서 owner가 loaded가 아닌 set은 `terminal.action.set: <owner>, the owner of <command>, is not a loaded plugin`으로 거부된다.

동작은 view 안에 산다. 탭은 그것을 params나 memory에 두지 않는다. view가 끝나면 그 동작도 끝나고, 다음 view에도 동작을 두려는 plugin은 그것을 다시 건다.

## Element

- 버튼의 막대는 composition의 overlay `actions`이며, terminal의 오른쪽 위, scrollbar의 왼쪽에 있다. 이름이 `탭 동작`인 `toolbar`이고, 탭에 동작이 없는 동안 숨는다.
- 각 버튼은 element 이름 `terminal.action`(`many`)과 id를 가진 `data-action`이 있는 `button` 요소이며, 각 id의 첫 set 순서로 놓인다. 테마의 card 색으로 label을 보이고, 키보드 focus는 accent 색의 테두리를 보인다.
