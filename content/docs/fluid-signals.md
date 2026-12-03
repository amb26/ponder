---
title: Fluid Signals API
category: Infusion
type: infusion-docs
---

<link href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css" rel="stylesheet" crossorigin="anonymous">

This page documents the API of `fluid.cell`, the primitive of the reactive library underlying Fluid Infusion 6.
You can read [background information](/docs/fluid-signals-background) on how `fluid.cell` offers extra capabilities
above traditional reactive libraries, and also a more
[extended essay](/post/2026-02-20-reactivity-for-malleability) explaining its goals in the context of a malleable substrate.

The raw markdown underlying these docs is available on [GitHub](https://raw.githubusercontent.com/amb26/ponder/refs/heads/main/content/docs/fluid-signals.md),
suitable for direct ingestion by your friendly local neighbourhood intelligence.

Some examples on this page are live - complete and self-contained, they can be edited, and are run once they are
free of errors: what each logs appears in the console beneath it. The other examples show syntax alone, e.g. a
fragment of a layer record, and are read-only. Every example is checked by Infusion's linter, down to the interiors of
its references and directives as Infusion reads them - hover over a marked error to see what is wrong, and, for an
editable example, a fix.

## Construction

### fluid.cell(initialValue, props)

* `{Any} [initialValue]` - The initial value to store in the cell
* `{Object} [props]` - Optional additional properties to contextualise the cell
* Returns: `{Cell}` - The freshly constructed cell

A fresh reactive cell is constructed, with an optional initial value and optional additional properties.

If the initial value is `undefined`, this will be upgraded to an [unavailable](#unavailable-values) value marking
the signal's value as uninitialised.

The supported properties in `props` are

* `{String} name` - Supplies a name or address for this cell, reported by [`fluid.cell.explain`](#fluidcellexplaincell)
  and [`fluid.cell.findCause`](#fluidcellfindcausecell). Cells allocated by the framework are named by the convention
  `<role> for path <component path>`, e.g. `potentia for path story-6.lostPlants`
* `{Function} equiv` - A policy `(oldValue, newValue) => Boolean` deciding when an update leaves the cell's value
  morally unchanged. If it finds the new value equivalent to the old, the cell keeps the value it held and notifies
  nothing downstream. It is consulted only when both values are available - otherwise, and for a cell without one,
  values are compared by `fluid.cell.equals`. `fluid.cell.isEquivalent(cell, oldValue, newValue)` applies a cell's
  policy. Two policies are supplied:
  * `fluid.equiv.elementwise` - Arrays of the same length holding identical elements in the same order, or plain
    objects with the same keys holding identical values, are equivalent - e.g. a list of components assembled afresh
  * `fluid.equiv.byKey(keyOf)` - Values are equivalent if identical, or if `keyOf` returns the same key for each

```js live
const records = fluid.cell([{name: "Vicia", shown: true}, {name: "Stellaria", shown: false}]);
const filter = fluid.cell(record => record.shown);

// A recomputed list of the same records, freshly allocated, notifies nothing
const visible = fluid.cell(undefined, {name: "visible", equiv: fluid.equiv.elementwise})
    .computed((records, filter) => records.filter(filter), [records, filter]);

fluid.cell.effect(list => console.log("Visible:", list.map(record => record.name)), [visible]); // Visible: ["Vicia"]
records.set([...records.get()]);                          // A fresh array of the same records - nothing logged
fluid.cell.stabilize();
records.set([...records.get(), {name: "Galium", shown: true}]); // Visible: ["Vicia", "Galium"]
fluid.cell.stabilize();
```

## Reading and writing

### Cell.get()

The value of a reactive cell can be read by calling `Cell.get`. This forces the reactive tree of computations
behind the cell to bring its value up to date. A call to `Cell.get` of some cell within the reactive context of a `computed`
function (that is, further up its call stack) will set up an automatic subscription of the function to updates of that cell, rerunning the function whenever the value
changes. If a further invocation of the `computed` does not execute `Cell.get` for that cell, the dynamic subscription
will be torn down.

To read a cell within a computation without subscribing to it, read it within
[`fluid.cell.untracked`](#fluidcelluntrackedfn).

### Cell.set(newValue, [options])

* `{any} newValue` The new value to which the cell is to be updated
* `{String|Object} [options]` Either a source tag to be applied to this update as it propagates, or an object holding
  any of
  * `{Any} source` - The source tag
  * `{String} cause` - Why the write was made, recorded for diagnostics alone and reported by
    [`fluid.cell.explain`](#fluidcellexplaincell). Unlike a source, it takes no part in propagation

The reactive cell's value can be updated by calling `Cell.set`. This will trigger a cascade of updates through the
reactive tree. Any computed values that are depended on by effects will be marked to execute when 
[`fluid.cell.stabilize`](#fluidcellstabilize) is next called. Computed values that are not depended on by effects will
only be updated if `Cell.get` is called for a cell which depends on them.

Optionally, at the time of calling `Cell.set`, the reactive update can be marked with a `source`, which encodes the
identity of the source in the world triggering the change. A source is usually a string, but may be any value compared
by identity, e.g. the self source of a component returned by
[`fluid.selfSource`](/docs/fluid-view#excluding-self-widgets-that-should-not-hear-their-own-changes). An effect marked
with a matching source in its `excludeSource` will skip notification. This scheme allows the reactive graph to avoid cyclically propagating changes
back to the same source which triggered them. The second example after [`fluid.effect`](#fluidcelleffectfn-staticsources-props) shows
this source tracking facility in action.

A source travels with the update through every computed value which depends on the cell, and also through effects. Any
cell which an effect sets whilst it runs is updated with the sources of the change which caused the effect to run, as
well as any source of its own. A change caused by a source therefore remains marked with it however many effects it
passes through - see [FLUID-5498](https://issues.fluidproject.org/browse/FLUID-5498). It is also carried across an
[asynchronous computation](#asynchronous-computations). Its eventual value, once it settles, reaches its dependents
still marked with the sources of the change which started it. Within an effect, this holds only for cells set
synchronously by the effect's function, not for any set later, e.g. after an `await`.

Each fresh change to a cell from outside the reactive graph carries only its own sources. The sources of an earlier change
don't linger on the cell, even while an asynchronous effect that the earlier change triggered is still pending.

Sources can also be applied to every cell set within a function by wrapping it with
`fluid.cell.withAmbientSource(source, fn)`, where `source` is a source or an array of them. This returns a function
suitable for use as an event listener. Calls may be nested, and a cell set within them carries the sources of each.

### Cell._value

A "blind read" of the current value of the cell, regardless of how stale it is, can be made by looking at the `_value`
property. This isn't recommended except in specialised cases, usually of framework-building.

## Relations and effects

### Cell.computed(fn, staticSources, props)

* `{Function | null} fn` - The function which will reactively evaluate this cell's value, or `null` if an existing relation is to be torn down
* `{Cell[]} [staticSources]` - Any statically known cell dependencies whose reactively evaluated arguments will be supplied to `fn` when it is called
* `{ComputedProps} [props]` - Optional additional properties to contextualise the computation
* Returns: `{Cell}` - This cell

`computed` is available as a function in the prototype of cells created via `fluid.cell`.

`Cell.computed` constructs or tears down a computed relationship between a target cell (`this` one) and one or more source cells
accepted by the supplied function `fn`. The function will be invoked when the pull of a reactive value via `Cell.get`
or an effect demands the value of the target cell and the values of one or more of the source cells have changed. The
function will be invoked with arguments formed by evaluating the values of the source cells supplied in `staticSources`.

As well as the source cells supplied in `staticSources`, any other cells that the
function references as it executes will also be tracked and schedule a reinvocation
of the function, following the standard tracking semantics of commodity signals implementations.

If any of the source cells evaluates to an [unavailable value](#unavailable-values), invocation of `fn` will be
short-circuited and upstream cells will receive a corresponding, perhaps wrapped, unavailable value directly.

The first `staticSource` cell, if there is one, will have a special status of establishing the *key* of the relationship
which will be unique in the context of the target cell. If there is no such cell, a `null` value will serve as the key.
If an existing relation is present on the target cell with the same key, it will be replaced by the supplied one.

If `null` is supplied in place of the `fn` argument, any existing relation with the same key will be torn down.

The additional `ComputedProps` argument can contain the following fields:

`{Object} ComputedProps`:
* `{Boolean} isFree` - Indicates if this is a "free" computation that will deliver unavailable values.

Here is a basic example setting up two cells connected by a simple computation:

<pre fluid-layers="ponder.codeBox">
import fluid from "https://unpkg.com/infusion-6@6.7.3/dist/FluidCell.mjs"

const A = fluid.cell(1);

const B = fluid.cell().computed(a => a + 1, [A]);

console.log("B's value computed to ", B.get()); // Outputs 2
</pre>

For a more advanced example setting up and tearing down bidirectional relationships, you can see the
visual test sample for [Bidirectional temperature conversion](https://ponder.org.uk/post/2026-02-20-reactivity-for-malleability/?selectedTest=bidirectional_tests_-_temperature_conversion_with_two_nodes)
in the extended essay.

### Asynchronous computations

A computation set up by [`Cell.computed`](#cellcomputedfn-staticsources-props) may be asynchronous. If its function
returns, rather than a plain value, either:

* A `Promise` representing a deferred value or error, or
* An `AsyncIterator`, e.g. as returned by an
[async generator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function*) function,
representing a bounded or unbounded sequence of deferred values,

the cell holds a [pending](#fluidpendingstalevalue-site) value until the promise settles, or until the first value is
yielded, and then the value it resolves to or yields. A promise which rejects leaves the cell holding an
[unavailable value](#unavailable-values) reporting the error. Computations which depend on the cell are not run with the
promise, but once its value is available.

Whether a computation is asynchronous is discovered from what its function returns, and so no declaration is needed -
an `async` function, and a plain function which returns a promise, are treated alike. Once a computation has returned a
promise or async iterator, its cell is marked pending from the outset of each later run.

The examples which load `fluid.cell` on its own, as here, load it from the latest release of Infusion 6 on npm, 6.7.3,
which predates this discovery - there, an asynchronous computation is declared by `Cell.asyncComputed` in place of
`Cell.computed`, with the same arguments.

Here's an example receiving a result through an asynchronous computation. Rather than manually waiting for event turns
as here, asynchronous results are more conveniently received through [fluid.cell.signalToPromise](#fluidcellsignaltopromisevalsignal), see below.

<pre fluid-layers="ponder.codeBox">
import fluid from "https://unpkg.com/infusion-6@6.7.3/dist/FluidCell.mjs"

const A = fluid.cell(1);

const B = fluid.cell().asyncComputed(a =>
    new Promise(resolve => setTimeout(() => resolve(a + 1), 0)), [A]);

B.get(); // Trigger fetch of B - returns unavailable value

await new Promise(resolve => setTimeout(() => resolve(), 0)); // Wait for async propagation

console.log("B's value computed to ", B.get()); // Outputs B's value computed to 2
</pre>

### fluid.cell.effect(fn, [staticSources], [props])

* `{Function} fn` - The function to execute reactively when any of the staticSources change
* `{Cell[]} staticSources` - The array of source cells whose values are dependencies for the effect
* `{Object}   [props]` - Optional properties to configure the effect
* `{Function} [props.onDispose]` - Optional cleanup function to run when the effect is disposed
* `{Boolean}  [props.isFree]` - If true, the effect will run even if some sources are unavailable, delivering unavailable values in their place.
* `{any}      [props.excludeSource]` - If this optional field is populated, a change triggered by `Cell.set` whose source (supplied as 
 the `source` argument there) matches this value will skip notifying this effect.
* `{any}      [props.includeSource]` - If this optional field is populated, only a change whose source matches this value
 will notify this effect.

* Returns: `{Effect}`

`fluid.cell.effect` accepts a function and arguments to run when one or more reactive values change. The signature
is similar to `Cell.compute` only an effect's `fn` is expected to have some side-effect upon the world,
such as printing a value or writing to a database, rather than computing a value internal to the reactive graph.
Values returned from `fn` are ignored.

Effects do not activate automatically. Every effect cell is specially marked to be activated by `fluid.cell.stabilize`
which will then pull reactive values through the graph and activate their `fn` if any of their reactive arguments have changed
as a result. 

Similarly to `Cell.compute`, if any cells referenced in `staticSources` or
in dynamically tracked reactive values resolve to an [unavailable value](#unavailable-values), and the effect is not
marked as `isFree`, notification of the function is skipped.

In order to deactivate the effect it needs to be explicitly disposed by calling the
`Effect.dispose()` method on the returned `Effect`. An effect represents a resource in the world outside the reactive graph and as such may require special actions
when it is torn down. The optional `props` argument accepts a callback `onDispose` which is called when the effect
is disposed via `Effect.dispose()`.

This simple example follows the pattern of previous examples, but actively pulls updates to B using an effect
rather than manually pulling them via `get()`:

<pre fluid-layers="ponder.codeBox">
import fluid from "https://unpkg.com/infusion-6@6.7.3/dist/FluidCell.mjs"

const A = fluid.cell(1);

const B = fluid.cell().computed(a => a + 1, [A]);

const Blogger = fluid.cell.effect(b =>
    console.log("B's value computed to ", b), [B]);

fluid.cell.stabilize(); // Outputs B's value computed to 2

A.set(2);

fluid.cell.stabilize() // Outputs B's value computed to 3

Blogger.dispose();
</pre>

This example shows `fluid.cell`'s ___source tracking___ facility. If a source of changes is tagged by using the 
`source` argument to [`Cell.set`](#cellsetnewvalue-options), changes due to this source can skip notifying an effect with a matching
`excludeSource` argument. This can be helpful when interfacing with external systems which should not be
notified of changes that they themselves have caused:

<pre fluid-layers="ponder.codeBox">
import fluid from "https://unpkg.com/infusion-6@6.7.3/dist/FluidCell.mjs"

const A = fluid.cell();
const B = fluid.cell().computed(a => a + 1, [A]);
const Blog = [];

const Beff = fluid.cell.effect(b =>
    console.log("B's value computed to ", b), [B],
    {excludeSource: "scrollbar"});

A.set(2);

fluid.cell.stabilize(); // Outputs B's value computed to 3

A.set(3, {source: "scrollbar"});

fluid.cell.stabilize(); // No notification: B excludes scrollbar source
</pre>

An effect which is skipped - because its arguments are unchanged, or through `includeSource` or `excludeSource` - keeps
observing every cell it read dynamically when it last ran, and still waits on any of them which is pending. An effect
downstream of an asynchronous computation therefore sees it settle even if it was skipped meanwhile.

### fluid.cell.stabilize()

`fluid.cell.stabilize` will run all effects whose reactive arguments have changed, after pulling updates through the reactive graph.
Example code is in the section on [`effects`](#fluidcelleffectfn-staticsources-props).

Unlike in many reactive frameworks, effects do not run eagerly or synchronously --- this choice is motivated in
the [deferred stabilization](/wip/2026-05-25-towards-deferred-stabilisation/) posting.

### fluid.cell.stabilizeAsync()

A helpful utility layered on top of `fluid.cell.stabilize` which as well as scheduling any effects, will also return
a promise which may be `await`ed, to be notified when any asynchronous computations launched by the stabilization
operation have successfully notified the effects which depend on them.

## Comprehension

When something updates, re-renders or turns over unexpectedly, ask the graph why before instrumenting it.

### fluid.cell.explain([cell])

* `{Cell} [cell]` The cell whose last change is to be explained. If absent, the cell whose update is in progress is
  used, so that it may be called from within a computation or effect
* Returns: `{String[]}` The descriptions of the cells along the whole chain of cause, starting with `cell`, or an empty
  array if there is no target

This is the first tool to reach for. It follows the chain reported by [`fluid.cell.findCause`](#fluidcellfindcausecell)
back to the cell whose change began the reaction. Where that cell was given its value by `set`, it reports why - the
`cause` and sources supplied to [`Cell.set`](#cellsetnewvalue-options) - and continues from the update during which it
was set, e.g. the effect which wrote it. The chain therefore reaches back past each write to what provoked it:

```js syntax
fluid.cell.explain(cell);
// ["flatMergedComputer for path story-6.lostPlants",
//  "potentia for path story-6.lostPlants (set: first write to cards of component at path story-6.lostPlants, ...)",
//  "during $effect at path load of component at path story-6.lostPlants", ...]
```

Pass `{cause: "..."}` to `Cell.set` in your own code to make its writes explain themselves.

### fluid.cell.findAllCauses()

Gathers the [causes](#fluidcellfindcausecell) of each source of the reaction in progress.

### fluid.cell.pendingEffects()

* Returns: `{Cell[]}` The effects holding the graph unsettled, e.g. those awaiting I/O or an asynchronous computation -
  the outstanding work for which `fluid.cell.settle` waits

### Profiling

To profile, or to find when events happen, wrap `fluid.cell.update` in the page and filter on `cell.name`, masking
instance numbers (`/\d+/g`) to aggregate.

### fluid.cell.findCause([cell])

* `{Cell} cell` If supplied, the cell whose update cause should be reported. If absent, any current
  reaction will be used instead.
* Returns: `{Cell[]}`

Reports the cause of any reaction which has updated a given cell, or else the one that is currently
in progress, in the form of an array of nodes reaching back from the supplied cell to the one whose modification
triggered the reaction. The triggering cell appears first in the array.

<pre fluid-layers="ponder.codeBox">
import fluid from "https://unpkg.com/infusion-6@6.7.3/dist/FluidCell.mjs"

const A = fluid.cell(1, {name: "A"});

const B = fluid.cell(undefined, {name: "B"}).computed(a => a + 1, [A]);

const Blogger = fluid.cell.effect(b => {
    const cause = fluid.cell.findCause();
    console.log("Causes of this update were ",
        cause.map(cause => cause.name).join(", "));
}, [B], {name: "Blogger"});

fluid.cell.stabilize(); // Outputs "Blogger"

A.set(2);

fluid.cell.stabilize(); // Outputs "Blogger, B, A"

Blogger.dispose();
</pre>

## Utilities

### fluid.cell.signalToPromise(valSignal)
* `{Cell<any>} valSignal` - The signal to monitor.
* Returns: `Promise<any>` - A Promise that resolves with the signal's first available value.

Gear from the world of signals into a Promise that can be `await`ed.

The [asynchronous computation](#asynchronous-computations) example from above is more conveniently written:

<pre fluid-layers="ponder.codeBox">
import fluid from "https://unpkg.com/infusion-6@6.7.3/dist/FluidCell.mjs";

const A = fluid.cell(1);

const B = fluid.cell().asyncComputed(a =>
    new Promise(resolve => setTimeout(() => resolve(a + 1), 0)), [A]);

console.log("B's value computed to ",
    await (fluid.cell.signalToPromise(B))); // Outputs B's value computed to 2
</pre>

### Cell.refresh(staticSources)

* `{Cell[]} [staticSources]` - An optional array of static source cells to identify the computation edge to be refreshed
* `this: {Cell}` The cell for which an incoming edge is to be refreshed

A method available on any `Cell`: Refreshes the value of the cell by re-evaluating its computation for the specified static sources.
Finds the incoming edge corresponding to the given static sources and triggers an update for this cell along that edge. Particularly
useful when the value is computed via an asynchronous activity in the world --- if the edge is async, the cell's value
will be set to stale and the asynchronous activity will be restarted.

### fluid.cell.untracked(fn)

* `{Function} fn` - The function to execute without tracking
* Returns: `{any}` - The value returned by `fn`

Executes a function, within a computation or effect, without subscribing the computation to any cell which the function
reads. This suits a value which is consulted rather than depended upon. For example, an effect which closes a popup on
a press outside it should read whether the popup is open, but should not rerun when it is opened, since opening it is no
reason to look again at a press made before it was opened:

```js syntax
fluid.cell.effect(press => {
    if (press && fluid.cell.untracked(() => popupOpen.get()) && !popup.contains(press.target)) {
        popupOpen.set(false);
    }
}, [lastPress]);
```

`untracked` is needed whenever an effect reads a value which it also writes, for example an effect which appends to a
history:

```js live
const validText = fluid.cell("first"), current = fluid.cell("start"), history = fluid.cell([]);

fluid.cell.effect(text => fluid.cell.untracked(() => {
    history.set([...history.get(), current.get()]);
    current.set(text);
}), [validText]);
fluid.cell.stabilize();

validText.set("second");
fluid.cell.stabilize();
console.log(history.get(), current.get()); // ["start", "first"] second
```

Without it, the effect depends on `history`, so each write reruns it, and it would append forever. An effect which keeps
triggering itself like this is stopped after `fluid.cell.maxEffectRuns` (100) runs within one stabilization, and is
reported, naming the effect, through `fluid.cell.reportCycle`, which logs to `console.error`. In the Integration Language
this is rarely needed, since a [`$method`](/docs/fluid-integration-language#method) runs untracked - an effect which
updates such values by calling a method needs no `untracked` of its own.

## Unavailable values

Some background on unavailable values is available on their [own page](/term/unavailable-value). An unavailable
value held at a cell represents a value which is either uninitialised, pending due to outstanding I/O, or an error.

Unavailable values can be received by [`effect`](#fluidcelleffectfn-staticsources-props)s by marking them with the `isFree` property --- otherwise, they
only receive fully settled, concrete values.

An unavailable value is created using the `fluid.unavailable` API, which in the simplest usage simply accepts a
string holding a message explaining why the value is unavailable. These values are normally created by frameworks
rather than users.

### fluid.unavailable(cause = {}, variety = "error")
* `{String|Object|Array} [cause={}]` - A list of dependencies or reasons for unavailability.
* `{String} [variety="error"]` - The variety of unavailable value:
* * `"error"` indicates a syntax issue that needs design intervention.
* * `"config"` indicates that an expected value has been configured away or is missing - the value may appear through regular user action
* * `"pending"` indicates the value depends on pending I/O which is expected to imminently resolve
* Returns: `{Unavailable}` An unavailable value marker.

A special variety of unavailable value represents a value which is temporarily stale as a result of I/O pending
to update it. This is created by `fluid.pending` which is just a wrapper for `fluid.unavailable`:

### fluid.pending(staleValue, site)
* `{Any} staleValue` - The most recently seen value before it became unavailable due to pending I/O.
* `{String} site` - The site or resource (e.g. URL) responsible for the pending I/O.
* Returns: `{Unavailable}` An object representing the unavailable state due to pending I/O.

### fluid.isUnavailable(totest)
* `{any} totest` - The value to be tested for being an unavailable value
* Returns `{Boolean}` `true` if the supplied value was an unavailable, `false` if it is a plain value.

For more complex examples of propagating and receiving unavailable states, please consult the test cases 
in [GitHub](https://github.com/fluid-project/infusion-6/blob/main/tests/framework-tests/core/js/FluidSignalsAsyncTests.js),
and in this context, "Error propagation across async graph", "Error propagation across async surfacing as promise rejection".
