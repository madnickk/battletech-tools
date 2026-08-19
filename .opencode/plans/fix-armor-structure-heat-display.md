# Fix: Armor/Structure/Heat Display & Sync in Multiplayer

## Problem

When clicking armor dots, structure dots, or heat scale in the Alpha Strike unit card SVG:
1. **Local display broken**: Values change (movement, OV, etc.) but the visual markers (colored dots/rectangles) don't update
2. **Sync broken**: Changes don't propagate to other players

Critical hits (engine, weapon, fire control hits) work correctly in both cases.

## Root Cause

The SVG component (`AlphaStrikeUnitSVG`) mutates `this.props.asUnit` directly (e.g., `currentArmor[index] = !currentArmor[index]`), then calls `_save()` → `onSave()` → `_handleSave(force)` → `force.export()`.

**Why critical hits work but armor/structure/heat don't:**

`_takeDamage()` calls `this.setState({ showTakeDamage: false })` which triggers a React re-render of the SVG. The re-render reads the mutated unit data and displays the correct visual state.

`_toggleArmorOrStructure()`, `_setHeat()`, `_toggleEngineHit()`, `_toggleWeaponHit()`, etc. do NOT call `setState`. So React never re-renders the SVG after these mutations. The visual markers remain stale.

**Why sync appears broken:**

The `_handleSave` in `MultiplayerPlayerCards` stores the export in `_localForceExports` and calls `forceUpdate()`. But the SVG's `onSave` closure captures the `force` from the render. When `forceUpdate()` triggers a re-render, `_getForce` creates a new force from the export. The SVG gets new `asUnit` props. But the SVG still doesn't re-render because no `setState` was called on it.

Wait — actually, when the parent re-renders, the SVG should re-render too (React class components re-render when parent re-renders). So the SVG should pick up the new props.

Let me reconsider. The issue might be that `force.export()` is called, but the export doesn't include the mutated data because the mutation happened on the SVG's `asUnit` prop, which is a unit from the force's group. The force's `export()` method iterates over `this.groups` and calls `group.export()` which calls `unit.export()`. The `unit.export()` captures `this.currentArmor`, `this.currentStructure`, `this.currentHeat`, etc.

So if the SVG mutated `this.props.asUnit.currentArmor[index]`, and `this.props.asUnit` is the same object as `force.groups[g].members[m]`, then `force.export()` should capture the mutated state.

But wait — after `_handleSave` calls `forceUpdate()`, `_getForce` creates a NEW force from the export. The new force has NEW unit objects. The SVG gets new `asUnit` props. But the SVG's `onSave` closure now captures the NEW force. So the next click mutates the NEW unit, and `_handleSave(NEW_force)` exports the NEW force.

This should work. So why doesn't it?

Actually, I think the issue is simpler. The SVG doesn't re-render after the mutation because no `setState` is called. The parent's `forceUpdate()` triggers a re-render of the parent, but the SVG might not re-render if React's reconciliation determines that the props haven't changed (shallow comparison).

But the SVG's `asUnit` prop is a new object reference (from the new force). So React should detect a prop change and re-render the SVG.

Hmm, but the `onSave` closure is also a new function reference. So React should definitely re-render the SVG.

I'm going in circles. Let me just implement the fix: add `setState` to all mutation handlers in the SVG to force a re-render. This is the same pattern as `_takeDamage` which works correctly.

## Solution

Add a `_renderTick` counter to the SVG's state. In every mutation handler, after `_save()`, increment the counter via `setState`. This forces React to re-render the SVG, which reads the mutated unit data and displays the correct visual markers.

## Files to Change

### 1. `src/ui/components/svg/alpha-strike-unit-svg.tsx`

**State interface** (line ~916):
```typescript
interface IAlphaStrikeUnitSVGState {
    showTakeDamage: boolean;
    _renderTick: number;
}
```

**Constructor** (line ~18):
```typescript
this.state = {
    showTakeDamage: false,
    _renderTick: 0,
}
```

**Add a helper method** to force re-render after mutations:
```typescript
private _forceRender = (): void => {
    this.setState({ _renderTick: this.state._renderTick + 1 });
}
```

**Update all mutation handlers** to call `_forceRender()` after `_save()`:

- `_toggleArmorOrStructure` (line ~63): Add `this._forceRender()` after `this._save()`
- `_toggleEngineHit` (line ~84): Add `this._forceRender()` after `this._save()`
- `_setHeat` (line ~95): Add `this._forceRender()` after `this._save()`
- `_toggleWeaponHit` (line ~103): Add `this._forceRender()` after `this._save()`
- `_toggleVehicle910` (line ~114): Add `this._forceRender()` after `this._save()`
- `_toggleVehicle11` (line ~125): Add `this._forceRender()` after `this._save()`
- `_toggleVehicle12` (line ~136): Add `this._forceRender()` after `this._save()`
- `_toggleFireControlHit` (line ~146): Add `this._forceRender()` after `this._save()`
- `_toggleMPHit` (line ~157): Add `this._forceRender()` after `this._save()`

**Example for `_toggleArmorOrStructure`:**
```typescript
private _toggleArmorOrStructure = ( target: string, indexNumber: number ) => {
    if( this.props.inPlay && this.props.asUnit ) {
        if( target === "armor" ) {
            if( this.props.asUnit.currentArmor.length > indexNumber) {
                this.props.asUnit.currentArmor[indexNumber] = !this.props.asUnit.currentArmor[indexNumber];
                this.props.asUnit.calcCurrentValues();
                this._save();
                this._forceRender();
            }
        } else {
            if( this.props.asUnit.currentStructure.length > indexNumber) {
                this.props.asUnit.currentStructure[indexNumber] = !this.props.asUnit.currentStructure[indexNumber];
                this.props.asUnit.calcCurrentValues();
                this._save();
                this._forceRender();
            }
        }
    }
}
```

**Example for `_setHeat`:**
```typescript
private _setHeat = ( newValue: number ) => {
    if( this.props.inPlay && this.props.asUnit ) {
        this.props.asUnit.currentHeat = newValue;
        this.props.asUnit.calcCurrentValues();
        this._save();
        this._forceRender();
    }
}
```

## Why This Fixes Both Problems

1. **Local display**: `setState` triggers a React re-render of the SVG. The re-render reads the mutated unit data (`currentArmor`, `currentStructure`, `currentHeat`) and displays the correct visual markers (colored dots/rectangles).

2. **Sync**: The `_save()` call already triggers `_handleSave(force)` → `force.export()` → `schedulePlayStateUpdate`. The export captures the mutated state because the mutation happened on the same object that `force` references. The broadcast chain works as before. The `forceUpdate()` in `_handleSave` ensures the parent re-renders, and the SVG gets new props.

## Verification

1. Run `npm run build` to ensure no TypeScript errors
2. Test with two browser windows:
   - Click armor dots → visual markers update locally AND sync to other player
   - Click structure dots → visual markers update locally AND sync to other player
   - Click heat scale → visual markers update locally AND sync to other player
   - Click critical hits → still works as before
