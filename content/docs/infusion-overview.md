---
title: Infusion Architectural Overview
category: Infusion
type: infusion-docs
---

This page gives a short architectural overview of Fluid Infusion 6: how a component is made from layers, how
its live contents are produced and kept up to date, and how components find one another. The details are
documented in the [Fluid Signals](/docs/fluid-signals),
[Fluid Integration Language](/docs/fluid-integration-language) (IL) 
and [Fluid View](/docs/fluid-view) pages, which this page links to throughout.

## Components are merges of layers

An Infusion component is not written as a class or a function. It is composed from **[layers](/docs/fluid-integration-language#layers)**:
plain, serialisable, JSON-like records, each registered under a global name with
[`fluid.def`](/docs/fluid-integration-language#fluiddeflayername-layer). A layer names the layers it builds on in its
[`$layers`](/docs/fluid-integration-language#layers) list:

```js syntax
fluid.def("my.counter", {
    $layers: "fluid.component",
    count: 0,
    label: "Count"
});

fluid.def("my.labelledCounter", {
    $layers: "my.counter",
    label: "Clicks"             // Overrides my.counter's label; count is inherited
});
```

A component's layers are ordered by the [C3 linearisation algorithm](/docs/linearisation-algorithm#c3-underneath),
the one used for Python's method resolution order: a layer beats the layers it inherits from, and a layer listed later
in `$layers` beats one listed earlier. Further layers can be added from outside the component's own definition:

* a **[linkage](/docs/fluid-integration-language#linkage)** (`$linkage`) states that any component bearing certain layers
  should also acquire others,
* a **dynamic layer** is named by a [reference](#references-are-resolved-in-context) in `$layers`, and
* a component's **[live layer](/docs/fluid-integration-language#creator-functions-layernameuserlayer)** records writes
  made to it while it runs.

The full ordering of all of these is given in the table under
[Merging and precedence](/docs/fluid-integration-language#merging-and-precedence).

Because any party can add a layer, or a linkage which applies a layer, to a component which they did not write,
without editing its source, Infusion satisfies the [**Open Authorial Principle**](/papers/onward-2016.pdf): a design
is open to further contribution by authors that its original author did not anticipate. This is what makes Infusion an
[**integration domain**](/term/integration-domain) in Stephen Kell's sense: a place whose language is specialised for
composition, and in which relations are expressed between values in context.

### The mat top

The layers are combined by a dictionary **merge aligned by key name**: wherever two layers supply a value at the
same key, those objects are merged key by key, and at any other value the stronger layer's value simply replaces the
weaker one's (see the [merge rules](/docs/fluid-integration-language#merging-and-precedence)). It helps to picture the
layers as a stack of mats, stacked weakest at the bottom. At each path in the component, the value which is seen is
the one from the topmost mat which defines that path, i.e. the one not overridden by any other layer's definition. We
call this the **mat top**.

The merge preserves **provenance**: every element of the mat top remembers which layer it came from. This can be
queried with [`fluid.layerForMember`](/docs/fluid-integration-language#fluidlayerformembercomponent-path), and it is what
allows an edit to a piece of a running component to be written back to the layer that supplied it, and a
component to be [transmitted](/docs/fluid-ptf#preserving-authorship) with its authorship lineage intact.

The merge is **reactive**. Redefining a layer, a linkage starting to apply, or a write to the live layer changes the
mat top, and the contents of a component's mat top at any time form its *definition*.

## Live elements

A definition is plain data. From it the framework instantiates the component's **live elements**, each of which has a
lifetime coextensive with the lifetime of its definition at the mat top: it is created when its definition arrives
there, and disposed when its definition is overridden or removed. Live elements are written as **signal records**,
whose keys start with `$`:

* [`$compute`](/docs/fluid-integration-language#compute) — a reactive cell holding a value computed by a pure function
  from other values,
* [`$effect`](/docs/fluid-integration-language#effect) — a reactive cell which performs a side effect whenever its
  arguments change,
* [`$method`](/docs/fluid-integration-language#method) — an invocable function, with arguments bound in context,
* [`$bindable`](/docs/fluid-integration-language#bindable) — an external resource, such as a socket or a third-party
  widget, which is allocated by `bind` and released by `unbind`,
* [`$component`](/docs/fluid-integration-language#component) — a subcomponent, itself made from layers in the same way.

Each reactive cell is a [`fluid.cell`](/docs/fluid-signals), the reactive primitive underlying the whole of Infusion.
For example:

```js live
fluid.def("my.rect", {
    $layers: "fluid.component",
    width: 3,
    height: 4,
    area: "$compute:my.multiply({self}.width, {self}.height)",
    log: "$effect:my.log({self}.area)"
});
my.multiply = (a, b) => a * b;
my.log = area => console.log("Area is " + area);

const rect = my.rect();
fluid.cell.stabilize();  // Area is 12
rect.width = 5;
fluid.cell.stabilize();  // Area is 20
```

## References are resolved in context

The values in a component refer to one another through IL **[references](/docs/fluid-integration-language#references)**,
strings of the form `{context}.member`, rather than through JavaScript variables. A reference names a
**[context](/docs/fluid-integration-language#context-names)** — e.g. `self`, a member name, or a layer name or its
final segment — which is resolved by searching outwards through the single-rooted component tree from the place where
the reference appears. The tree therefore acts as a source of **structural scope**, in the spirit of
[Boxer](https://boxer-project.github.io/), where what a name means depends on where it sits in a visible structure:

```js live
fluid.def("my.toolbar", {
    $layers: "fluid.component",
    theme: "{app}.theme"      // Whichever my.app encloses this toolbar
});

fluid.def("my.app", {
    $layers: "fluid.component",
    theme: "dark",
    toolbar: {
        $component: {
            $layers: "my.toolbar"
        }
    }
});

const app = my.app();
fluid.cell.stabilize();
console.log(app.toolbar.theme); // "dark"
```

Since `my.toolbar` names its collaborator by context rather than by path, a cluster of cooperating components can be
relocated and reused at a different path in the tree, and still resolve. A reference which nothing in scope satisfies
expresses an unresolved **environmental dependency**: something which a host environment is expected to provide, for
example by placing the cluster beneath a component bearing the right name or layer.

## Turnover: how a component adapts

When the contents of a component's mat top change, the component undergoes a reactive **turnover**. `fluid.cell`'s
[deferred stabilisation](/post/2026-06-28-fully-deferred-stabilization) means that no effect runs while the
change is still spreading; there is a "reactive pause" while the component adapts, which ends with
[`fluid.cell.stabilize()`](/docs/fluid-signals#fluidcellstabilize), called automatically at the end of the current task.
During turnover:

1. any live element whose definition is still at the mat top unchanged is **carried forward** to the new instance
   of the component — a `$compute` keeps its value, a `$bindable` keeps its resource, a subcomponent keeps its own state,
2. live elements whose definitions have left the mat top are **disposed** — effects are torn down, bindables unbound,
   subcomponents destroyed,
3. fresh live elements are **allocated** for definitions which are new at the mat top.

Turnover is therefore proportionate to the change: overriding one member of a large component rebuilds just that member
and whatever depends on it.

## Unavailable values and forward references

A reference may point to something which does not yet exist: a subcomponent which has not yet been constructed, a layer
which is still loading, or a member which is in the middle of being torn down. Rather than throwing, or yielding
`undefined`, such a reference yields an **[unavailable value](/term/unavailable-value)**.
An unavailable argument short-circuits reactive evaluation: a `$compute`
over it is not called but is itself unavailable, and an `$effect` over it does not run. When the missing item
appears, everything downstream of it is evaluated in the normal way.

As a result, a component may freely make a **forward reference** to subcomponents at any depth, e.g.
`"{editor}.panel.selection"`, without regard to the order in which parts of the component tree are actually
constructed or torn down. This workflow is invisible to the author, who only states which values relate to which.
A component whose own layers are incomplete is itself [unavailable](/docs/fluid-integration-language#unavailable-components),
and allocates no effects until it is complete.

## Footprint

Infusion is intended as an alternative to a traditional web framework such as React or Vue, with its own
[view layer](/docs/fluid-view) rendering markup reactively from components. Its bundle size, currently about 85K gzipped,
would be unacceptable in a commercial web framework, but is a workable footprint for a domestic consumer of a
malleable [substrate](/term/substrate) interface — enjoying the ability to see, address and change every part of the interface
while it runs, and transmit parts of it to other similar substrates.
