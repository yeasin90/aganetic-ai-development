using System.Text;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/cars")]
public sealed class CarsController(ICarService carService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<Car>>(StatusCodes.Status200OK)]
    public ActionResult<IReadOnlyList<Car>> GetAll()
    {
        return Ok(carService.GetAll());
    }

    [HttpGet("available")]
    [ProducesResponseType<IReadOnlyList<Car>>(StatusCodes.Status200OK)]
    public ActionResult<IReadOnlyList<Car>> GetAvailable()
    {
        return Ok(carService.GetByStatus("Available"));
    }

    [HttpGet("sold")]
    [ProducesResponseType<IReadOnlyList<Car>>(StatusCodes.Status200OK)]
    public ActionResult<IReadOnlyList<Car>> GetSold()
    {
        return Ok(carService.GetByStatus("Sold"));
    }

    [HttpGet("starts-with/{letter?}")]
    [ProducesResponseType<IReadOnlyList<Car>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public ActionResult<IReadOnlyList<Car>> GetStartsWith(string? letter)
    {
        if (string.IsNullOrEmpty(letter) ||
            !Rune.TryGetRuneAt(letter, 0, out var rune) ||
            rune.Utf16SequenceLength != letter.Length ||
            !Rune.IsLetter(rune))
        {
            return BadRequest();
        }

        return Ok(carService.GetByMakeStartingWith(letter));
    }

    [HttpPut("{id:int}/sold")]
    [ProducesResponseType<Car>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public ActionResult<Car> MarkSold(int id)
    {
        var car = carService.UpdateStatus(id, "Sold");
        return car is null ? NotFound() : Ok(car);
    }

    [HttpPut("{id:int}/available")]
    [ProducesResponseType<Car>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public ActionResult<Car> MarkAvailable(int id)
    {
        var car = carService.UpdateStatus(id, "Available");
        return car is null ? NotFound() : Ok(car);
    }
}
