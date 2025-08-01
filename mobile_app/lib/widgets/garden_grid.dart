import 'package:flutter/material.dart';

/// Interactive square-foot garden grid.
///
/// * [rows] × [cols] defines grid dimensions.
/// * [assignments] maps a zero-based cell index to a `plantId` string.
/// * [onChange] is invoked with an updated copy whenever a drag-move occurs.
class GardenGrid extends StatefulWidget {
  const GardenGrid({
    super.key,
    required this.rows,
    required this.cols,
    required this.assignments,
    required this.onChange,
  });

  final int rows;
  final int cols;
  final Map<int, String> assignments;
  final ValueChanged<Map<int, String>> onChange;

  @override
  State<GardenGrid> createState() => _GardenGridState();
}

class _GardenGridState extends State<GardenGrid> {
  late Map<int, String> _cells;

  @override
  void initState() {
    super.initState();
    _cells = Map<int, String>.from(widget.assignments);
  }

  void _movePlant(int from, int to) {
    if (from == to) return;
    final plant = _cells.remove(from);
    if (plant != null) {
      _cells[to] = plant;
      setState(() {});
      widget.onChange(Map<int, String>.from(_cells));
    }
  }

  @override
  Widget build(BuildContext context) {
    final total = widget.rows * widget.cols;
    return GridView.builder(
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: widget.cols,
      ),
      itemCount: total,
      itemBuilder: (context, index) {
        final plantId = _cells[index];
        return DragTarget<int>(
          key: ValueKey('target-$index'),
          onWillAccept: (data) => data != null && data != index,
          onAccept: (from) => _movePlant(from, index),
          builder: (context, candidate, rejected) {
            return LongPressDraggable<int>(
              data: index,
              feedback: _buildCell(plantId, dragging: true),
              childWhenDragging: _buildCell(null, dimmed: true),
              child: _buildCell(plantId, key: ValueKey('cell-$index')),
            );
          },
        );
      },
    );
  }

  Widget _buildCell(
    String? plantId, {
    bool dragging = false,
    bool dimmed = false,
    Key? key,
  }) {
    final color = dragging
        ? Colors.green.withOpacity(0.8)
        : dimmed
            ? Colors.grey.shade200
            : Colors.green.shade100;
    return Container(
      key: key,
      decoration: BoxDecoration(
        border: Border.all(color: Colors.black12),
        color: color,
      ),
      alignment: Alignment.center,
      child: Text(
        plantId ?? '',
        style: const TextStyle(fontSize: 12),
        textAlign: TextAlign.center,
      ),
    );
  }
}

